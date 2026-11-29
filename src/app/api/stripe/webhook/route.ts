import { NextResponse } from "next/server";
import { Types } from "mongoose";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import connectToDatabase from "@/lib/db";
import User from "@/models/User";
import Transaction from "@/models/Transaction";
import CreditTransaction from "@/models/CreditTransaction";

export const runtime = "nodejs";

export async function POST(request: Request) {
  // Stripe needs the raw body to verify the signature
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err: any) {
    console.error("Stripe webhook verification failed:", err.message);
    return NextResponse.json(
      { error: `Webhook Error: ${err.message}` },
      { status: 400 }
    );
  }

  if (event.type !== "checkout.session.completed") {
    return NextResponse.json({ received: true });
  }

  try {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.userId;
    const creditsAmount = parseInt(session.metadata?.creditsAmount || "0", 10);
    const packageId = session.metadata?.packageId;

    if (session.payment_status !== "paid") {
      return NextResponse.json({ received: true, message: "Not paid yet" });
    }

    if (!userId || !Types.ObjectId.isValid(userId) || !(creditsAmount > 0)) {
      console.warn("Missing or invalid userId / creditsAmount in session metadata");
      return NextResponse.json({ received: true });
    }

    await connectToDatabase();

    // stripeSessionId is unique, so creating the transaction first makes the
    // credit grant idempotent even if Stripe delivers the event twice at once.
    try {
      await Transaction.create({
        userId,
        stripeSessionId: session.id,
        amount: session.amount_total ?? 0,
        currency: session.currency ?? "usd",
        creditsGranted: creditsAmount,
        status: "completed",
        metadata: session.metadata,
      });
    } catch (err: any) {
      if (err?.code === 11000) {
        return NextResponse.json({ received: true, message: "Already processed" });
      }
      throw err;
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        $inc: { credits: creditsAmount },
        $set: { plan: packageId === "enterprise" ? "enterprise" : "pro" },
      },
      { new: true }
    );

    if (!updatedUser) {
      console.error(`User ${userId} not found during webhook processing`);
      await Transaction.deleteOne({ stripeSessionId: session.id });
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    await CreditTransaction.create({
      userId,
      amount: creditsAmount,
      reason: `Purchased ${packageId ?? "credits"} pack`,
      referenceType: "purchase",
      referenceId: session.id,
    });

    console.log(`Credits added: ${creditsAmount}. New balance: ${updatedUser.credits}`);
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook processing failed:", error);
    // 500 makes Stripe retry the event later
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }
}
