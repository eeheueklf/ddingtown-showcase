import { NextRequest, NextResponse } from "next/server";
import { SOMETHING_CRAFT_NAME_MAP, SOMETHING_PROFILE_ID } from "@/lib/data/fisher_crafts";
import { SOMETHING_SEA_NAME_MAP } from "@/lib/data/fisher_boat_fishing";
import { syncFromSnapshot, CRAFTS_SYNC_CONFIG, SEA_STATUS_TABLE } from "@/lib/server/something-sync";

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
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
