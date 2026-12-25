import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // Otherwise next dev adds a block to AGENTS.md that tells agents to follow its upgrade reminders,
  // and a reminder can stop a build that an agent started. Next.js is updated on purpose, see docs/token-studio.md.
  experimental: { agentUpgrade: false },
};

export default nextConfig;
