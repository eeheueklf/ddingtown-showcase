import { NextRequest, NextResponse } from "next/server";
import { SOMETHING_FOOD_NAME_MAP, SOMETHING_FOOD_PROFILE_ID } from "@/lib/data/farmer_cooking";
import { syncFromSomething, COOKS_SYNC_CONFIG, isCookResetDay, kstDayOfMonth } from "@/lib/server/something-sync";

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  if (!isCookResetDay()) {
    return NextResponse.json({ ok: true, skipped: true, reason: "not_reset_day", kstDay: kstDayOfMonth() });
  }

  const result = await syncFromSomething({
    ...COOKS_SYNC_CONFIG,
    nameMap: SOMETHING_FOOD_NAME_MAP,
    profileId: SOMETHING_FOOD_PROFILE_ID,
  });

  return NextResponse.json(result);
}
