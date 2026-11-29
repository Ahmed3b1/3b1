import { NextResponse } from "next/server";
import { Types } from "mongoose";
import connectToDatabase from "@/lib/db";
import Flow from "@/models/Flow";
import Execution from "@/models/Execution";
import { executeFlow } from "@/lib/execution-engine";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

// Set USE_QUEUE=true only when a BullMQ worker (src/workres) is running on a
// separate server. Vercel cannot host a long-running worker, so by default the
// flow is executed inside this request.
const USE_QUEUE = process.env.USE_QUEUE === "true";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ flowId: string }> }
) {
  try {
    const { flowId } = await params;

    if (!Types.ObjectId.isValid(flowId)) {
      return NextResponse.json({ error: "Invalid flow id" }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));

    const { success } = await rateLimit(flowId, 10, 60);
    if (!success) {
      return NextResponse.json(
        { error: "Rate limit exceeded" },
        { status: 429 }
      );
    }

    await connectToDatabase();

    const flowExists = await Flow.exists({ _id: flowId });
    if (!flowExists) {
      return NextResponse.json({ error: "Flow not found" }, { status: 404 });
    }

    const execution = await Execution.create({
      flowId,
      status: "pending",
      triggerData: body,
      steps: [],
    });

    if (USE_QUEUE) {
      // loaded lazily so Redis is only touched when the queue is really used
      const { flowQueue } = await import("@/lib/queue/client");
      await flowQueue.add("execute-flow", {
        flowId,
        triggerData: body,
        executionId: execution._id.toString(),
      });

      return NextResponse.json({
        message: "Webhook received, execution queued",
        executionId: execution._id,
      });
    }

    try {
      await executeFlow(flowId, body, execution._id.toString());
      return NextResponse.json({
        message: "Webhook received, execution completed",
        executionId: execution._id,
      });
    } catch (error: any) {
      // executeFlow already marked the execution as failed
      return NextResponse.json(
        {
          error: "Flow execution failed",
          details: error.message,
          executionId: execution._id,
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
