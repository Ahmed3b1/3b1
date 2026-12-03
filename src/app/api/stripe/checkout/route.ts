import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { stripe } from "@/lib/stripe";

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { packageId } = await request.json();
    let priceData: any;
    let credits = 0;

    switch (packageId) {
      case "starter":
        credits = 50;
        priceData = {
          currency: "usd",
          product_data: {
            name: "Starter Pack - 50 Credits",
            description: "50 AI Automation Credits",
          },
          unit_amount: 1000,
        };
        break;

      case "pro":
        credits = 100;
        priceData = {
          currency: "usd",
          product_data: {
            name: "Pro Plan - 100 Credits",
            description: "100 AI Automation Credits",
          },
          unit_amount: 2000, // $20.00
        };
        break;

      case "enterprise":
        credits = 1000;
        priceData = {
          currency: "usd",
          product_data: {
            name: "Enterprise Plan - 1000 Credits",
            description: "1000 AI Automation Credits",
          },
          unit_amount: 10000, // $100.00
        };
        break;

      default:
        return NextResponse.json(
          { error: "Invalid package" },
          { status: 400 }
        );
    }

    // Use the address the user is really on; NEXT_PUBLIC_APP_URL is only a fallback.
    // (A missing or localhost value there makes Stripe reject the redirect URLs.)
    const baseUrl = (request.headers.get("origin") ?? process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
    if (!baseUrl.startsWith("http")) {
      return NextResponse.json(
        { error: "Site URL is unknown. Set NEXT_PUBLIC_APP_URL in the environment variables." },
        { status: 500 }
      );
    }

    const checkoutSession = await stripe.checkout.sessions.create({
      line_items: [
        {
          price_data: priceData,
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${baseUrl}/dashboard/billing?success=true`,
      cancel_url: `${baseUrl}/dashboard/billing?canceled=true`,
      client_reference_id: session.user.id,
      metadata: {
        userId: session.user.id,
        creditsAmount: credits.toString(),
        packageId: packageId,
      },
    });

    return NextResponse.json({ url: checkoutSession.url });
  } catch (err: any) {
    console.error("Stripe checkout error:", err);
    return NextResponse.json(
      { error: err?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}