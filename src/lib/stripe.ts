import Stripe from "stripe";

// The Stripe client is created on first use (not when the file is loaded), so
// `next build` works even before STRIPE_SECRET_KEY is added in Vercel.
// No apiVersion is pinned: the installed stripe package uses its own matching version.
let client: Stripe | null = null;

function getStripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      throw new Error("STRIPE_SECRET_KEY is not configured");
    }
    client = new Stripe(key);
  }
  return client;
}

export const stripe = new Proxy({} as Stripe, {
  get(_target, prop) {
    return Reflect.get(getStripe(), prop);
  },
});
