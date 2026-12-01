import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

type FinanceData = {
  accounts: unknown[];
  transactions: unknown[];
  allocations: unknown[];
};

function isFinanceData(value: unknown): value is FinanceData {
  if (typeof value !== "object" || value === null) return false;
  const data = value as Partial<FinanceData>;
  return (
    Array.isArray(data.accounts) &&
    Array.isArray(data.transactions) &&
    Array.isArray(data.allocations)
  );
}

async function getAuthenticatedClient() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;
  return { supabase, user };
}

export async function GET() {
  const context = await getAuthenticatedClient();
  if (!context) {
    return NextResponse.json({ error: "Sesi login tidak ditemukan." }, { status: 401 });
  }

  const { data, error } = await context.supabase
    .from("finance_data")
    .select("data, updated_at")
    .eq("user_id", context.user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Data keuangan belum dapat dimuat." }, { status: 503 });
  }

  return NextResponse.json(
    { data: data?.data ?? null, updatedAt: data?.updated_at ?? null },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function PUT(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 403 });
  }

  const context = await getAuthenticatedClient();
  if (!context) {
    return NextResponse.json({ error: "Sesi login tidak ditemukan." }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  const data =
    typeof body === "object" && body !== null && "data" in body
      ? body.data
      : null;

  if (!isFinanceData(data)) {
    return NextResponse.json({ error: "Format data keuangan tidak valid." }, { status: 400 });
  }

  if (JSON.stringify(data).length > 1_000_000) {
    return NextResponse.json({ error: "Data keuangan terlalu besar." }, { status: 413 });
  }

  const updatedAt = new Date().toISOString();
  const { error } = await context.supabase.from("finance_data").upsert(
    { user_id: context.user.id, data, updated_at: updatedAt },
    { onConflict: "user_id" },
  );

  if (error) {
    return NextResponse.json({ error: "Data belum berhasil disimpan ke Supabase." }, { status: 503 });
  }

  return NextResponse.json(
    { ok: true, updatedAt },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
