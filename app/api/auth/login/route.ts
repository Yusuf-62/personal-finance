import { NextResponse, type NextRequest } from "next/server";
import { isAllowedUsername } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 403 });
  }

  const body: unknown = await request.json().catch(() => null);
  const username =
    typeof body === "object" && body !== null && "username" in body
      ? body.username
      : undefined;
  const password =
    typeof body === "object" && body !== null && "password" in body
      ? body.password
      : undefined;

  if (!isAllowedUsername(username, process.env.AUTH_USERNAME)) {
    return NextResponse.json({ error: "ID atau password salah." }, { status: 401 });
  }

  if (typeof password !== "string" || password.length === 0) {
    return NextResponse.json({ error: "ID atau password salah." }, { status: 401 });
  }

  const email = process.env.AUTH_EMAIL;
  if (!email) {
    return NextResponse.json({ error: "Login belum dikonfigurasi." }, { status: 503 });
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return NextResponse.json({ error: "ID atau password salah." }, { status: 401 });
  }

  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
