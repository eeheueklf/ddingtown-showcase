import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { fetchMinecraftUuidByName } from "@/features/(home)/auth/service/mojangService";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const name = searchParams.get("name")?.trim() ?? "";

  if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) {
    return NextResponse.json({ uuid: null, name: null }, { status: 400 });
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: () => {},
      },
    }
  );
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ uuid: null, name: null }, { status: 401 });

  try {
    const result = await fetchMinecraftUuidByName(name);
    return NextResponse.json({ uuid: result?.id ?? null, name: result?.name ?? null });
  } catch {
    return NextResponse.json({ uuid: null, name: null }, { status: 502 });
  }
}
