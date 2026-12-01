export function isAllowedEmail(
  candidate: unknown,
  configuredEmail: string | undefined,
): candidate is string {
  return (
    typeof candidate === "string" &&
    Boolean(configuredEmail) &&
    candidate.trim().toLowerCase() === configuredEmail?.trim().toLowerCase()
  );
}
