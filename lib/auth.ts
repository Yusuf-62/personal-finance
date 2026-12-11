export type LoginCredentials = {
  email: string;
  password: string;
};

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

export function parseLoginCredentials(value: unknown): LoginCredentials | null {
  if (typeof value !== "object" || value === null) return null;

  const body = value as Record<string, unknown>;
  if (
    typeof body.email !== "string" ||
    typeof body.password !== "string" ||
    body.email.length > 320 ||
    body.password.length === 0 ||
    body.password.length > 1024
  ) {
    return null;
  }

  return { email: body.email.trim(), password: body.password };
}
