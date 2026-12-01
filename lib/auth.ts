export function isAllowedUsername(
  candidate: unknown,
  configuredUsername: string | undefined,
): candidate is string {
  return typeof candidate === "string" && Boolean(configuredUsername) && candidate === configuredUsername;
}
