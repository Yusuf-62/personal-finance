import { NextResponse, type NextRequest } from "next/server";
import { isAllowedEmail } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type LoginBody = {
  email: string;
  password: string;
};

function parseLoginBody(value: unknown): LoginBody | null {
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

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 403 });
  }

  const body: unknown = await request.json().catch(() => null);
  const credentials = parseLoginBody(body);

  if (!credentials || !isAllowedEmail(credentials.email, process.env.AUTH_EMAIL)) {
    return NextResponse.json(
      { error: "Email atau password tidak valid." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword(credentials);

    if (error) {
      return NextResponse.json(
        { error: "Email atau password tidak valid." },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Layanan login sedang tidak tersedia. Coba lagi nanti." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
