import Stripe from "stripe";

// No apiVersion pinned on purpose: the installed stripe package uses its own
// matching API version, so a mismatched literal can never break the build.
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "");
