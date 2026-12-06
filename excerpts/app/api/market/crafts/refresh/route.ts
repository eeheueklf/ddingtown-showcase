import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SOMETHING_CRAFT_NAME_MAP, SOMETHING_PROFILE_ID } from "@/lib/data/fisher_crafts";
import { SOMETHING_SEA_NAME_MAP } from "@/lib/data/fisher_boat_fishing";
import { syncFromSnapshot, CRAFTS_SYNC_CONFIG, SEA_STATUS_TABLE } from "@/lib/server/something-sync";

export async function POST() {
  const cookieStore = await cookies();
  const authSupabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) =>
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          ),
      },
    }
  );
  const { data: { user } } = await authSupabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const result = await syncFromSnapshot({
    craftConfig: {
      ...CRAFTS_SYNC_CONFIG,
      nameMap: SOMETHING_CRAFT_NAME_MAP,
      profileId: SOMETHING_PROFILE_ID,
    },
    seaNameMap: SOMETHING_SEA_NAME_MAP,
    seaStatusTable: SEA_STATUS_TABLE,
  });

  return NextResponse.json(result);
}
