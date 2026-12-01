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
    return NextResponse.json({ error: "Alamat email tidak dapat digunakan untuk masuk." }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ error: "Login belum dikonfigurasi di server." }, { status: 503 });
  }

  const generated = await fetch(`${supabaseUrl}/auth/v1/admin/generate_link`, {
    method: "POST",
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ type: "magiclink", email }),
    cache: "no-store",
  }).catch(() => null);

  if (!generated?.ok) {
    return NextResponse.json({ error: "Tidak dapat membuat sesi. Coba lagi nanti." }, { status: 503 });
  }

  const link = (await generated.json().catch(() => null)) as
    | { hashed_token?: unknown }
    | null;
  if (typeof link?.hashed_token !== "string") {
    return NextResponse.json({ error: "Tidak dapat membuat sesi. Coba lagi nanti." }, { status: 503 });
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    token_hash: link.hashed_token,
    type: "magiclink",
  });

  if (error) {
    return NextResponse.json({ error: "Tidak dapat membuat sesi. Coba lagi nanti." }, { status: 503 });
  }

  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
