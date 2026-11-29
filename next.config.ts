import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page of this app depends on the logged-in user and the database,
  // so Cache Components (which forces Suspense around all of that) stays off.
  cacheComponents: false,
};

export default nextConfig;
