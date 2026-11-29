import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { executeFlow } from "@/lib/execution-engine";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ flowId: string }> }
) {
  try {
    const { flowId } = await params;
    if (!Types.ObjectId.isValid(flowId)) {
      return NextResponse.json({ error: "Invalid flow id" }, { status: 400 });
    }
    const body = await req.json().catch(() => ({}));
    const result = await executeFlow(flowId, body);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Webhook trigger failed:", error);
    return NextResponse.json(
      { error: "Flow execution failed", details: error.message },
      { status: 500 }
    );
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ flowId: string }> }
) {
  try {
    const { flowId } = await params;
    if (!Types.ObjectId.isValid(flowId)) {
      return NextResponse.json({ error: "Invalid flow id" }, { status: 400 });
    }
    const url = new URL(req.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());

    const result = await executeFlow(flowId, queryParams);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Webhook trigger failed:", error);
    return NextResponse.json(
      { error: "Flow execution failed", details: error.message },
      { status: 500 }
    );
  }
}