"use server";

import { Types } from "mongoose";
import { auth } from "@/auth";
import { WorkflowNode, WorkflowEdge } from "@/lib/workflow/types";
import { deductCredits } from "@/lib/billing/credits";
import { COST_CONFIG } from "@/lib/billing/costs";
import CreditTransaction from "@/models/CreditTransaction";
import Flow from "@/models/Flow";
import Template from "@/models/Template";
import connectToDatabase from "@/lib/db";
import { nanoid } from "nanoid";


export async function cloneTemplateToFlow(templateId: string) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return { success: false, error: "Unauthorized" }
        }

        if (!Types.ObjectId.isValid(templateId)) {
            return { success: false, error: "Template not found" }
        }

        await connectToDatabase()

        // Check the template first so credits are never charged for a missing template
        const template = await Template.findById(templateId)
        if (!template) {
            return { success: false, error: "Template not found" }
        }

        const reason = `Clone Template: ${template.name}`
        const deduction = await deductCredits({
            userId: session.user.id,
            amount: COST_CONFIG.FLOW_CREATE,
            reason,
            referenceType: "flow",
            referenceId: "pending",
        });
        if (!deduction.success) {
            return { success: false, error: deduction.error }
        }

        const nodeIdMap = new Map<string, string>();

        const newNodes: WorkflowNode[] = template.nodes.map((node: WorkflowNode) => {
            const newId = `node_${nanoid(10)}`;
            nodeIdMap.set(node.id, newId);

            const data = JSON.parse(JSON.stringify(node.data))
            return {
                ...node,
                id: newId,
                // the canvas looks the node up by data.type
                data: { ...data, type: data.type ?? node.type },
            }
        });

        const newEdges: WorkflowEdge[] = template.edges.map((edge: WorkflowEdge) => {
            const newSource = nodeIdMap.get(edge.source);
            const newTarget = nodeIdMap.get(edge.target);

            if (!newSource || !newTarget) {
                console.warn(`Skipping edge ${edge.id} due to missing source/target mapping`)
                return null;
            }
            return {
                ...edge,
                id: `edge_${nanoid(10)}`,
                source: newSource,
                target: newTarget,
            };
        }).filter(Boolean) as WorkflowEdge[];

        const newFlow = await Flow.create({
            flowId: nanoid(),
            userId: session.user.id,
            name: `${template.name}`,
            description: template.description,
            nodes: newNodes,
            edges: newEdges,
            published: false,
        });

        await CreditTransaction.findOneAndUpdate(
            { userId: session.user.id, referenceId: "pending", reason },
            { $set: { referenceId: newFlow._id.toString() } },
            { sort: { createdAt: -1 } }
        );

        return { success: true, flowId: newFlow._id.toString() };
    } catch (error) {
        console.error("Error cloning template:", error)
        return { success: false, error: "Failed to create flow from template" }
    }
}
