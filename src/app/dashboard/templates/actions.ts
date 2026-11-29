"use server";

import { cloneTemplateToFlow } from "@/app/actions/workflows";
import { redirect } from "next/navigation";

// Returns an error message on failure (production hides messages of thrown
// errors, so the button could never show "Insufficient credits").
export async function createFlowFromTemplate(templateId: string) {
    const result = await cloneTemplateToFlow(templateId);

    if (result.success && result.flowId) {
        redirect(`/dashboard/flows/${result.flowId}`);
    }

    return { error: result.error || "Failed to create flow from template" };
}
