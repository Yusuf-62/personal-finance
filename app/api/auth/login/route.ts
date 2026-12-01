import { NextResponse, type NextRequest } from "next/server";
import { isAllowedEmail } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 403 });
  }

  const body: unknown = await request.json().catch(() => null);
  const candidate =
    typeof body === "object" && body !== null && "email" in body
      ? body.email
      : undefined;
  const email = process.env.AUTH_EMAIL;

  if (!isAllowedEmail(candidate, email)) {
    return NextResponse.json(
      { message: "Jika email terdaftar, tautan masuk akan dikirim ke inbox." },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!email) {
    return NextResponse.json({ error: "Login belum dikonfigurasi." }, { status: 503 });
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: new URL("/auth/callback", request.url).toString(),
    },
  });

  if (error) {
    return NextResponse.json(
      { error: "Tautan masuk belum dapat dikirim. Coba lagi nanti." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { message: "Jika email terdaftar, tautan masuk akan dikirim ke inbox." },
    { headers: { "Cache-Control": "no-store" } },
  );
}
