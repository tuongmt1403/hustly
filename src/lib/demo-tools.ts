export function areDemoToolsEnabled(
  nodeEnv = process.env.NODE_ENV,
  allowDemoTools = process.env.ALLOW_DEMO_TOOLS
): boolean {
  return (
    nodeEnv !== "production" &&
    allowDemoTools !== "false"
  );
}
