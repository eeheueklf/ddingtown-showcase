import { supabaseServer } from "@/shared/service/supabase-server-client";
import { stripSomethingPrefix, parsePriceFromStatus, kstToday } from "@/lib/utils/something";

const THROTTLE_MS = 10 * 60 * 1000;

function pricesEqual(a: Record<string, number>, b: Record<string, number>): boolean {
  const ak = Object.keys(a);
  const bk = Object.keys(b);
  if (ak.length !== bk.length) return false;
  return ak.every((k) => a[k] === b[k]);
}

export type SomethingSyncResult = {
  ok: boolean;
  settled?: boolean;
  changed?: boolean;
  throttled?: boolean;
  error?: string;
};

export type SomethingSyncConfig = {
  apiUrl: string;
  stateTable: string;
  pricesTable: string;
  nameMap: Record<string, string>;
  profileId: string;
};

export async function syncFromSomething(cfg: SomethingSyncConfig): Promise<SomethingSyncResult> {
  const today = kstToday();
  const nowIso = new Date().toISOString();
  const throttleCutoff = new Date(Date.now() - THROTTLE_MS).toISOString();

  await supabaseServer
    .from(cfg.stateTable)
    .upsert(
      { id: 1, date_kst: today, settled: false, last_fetched_at: null, last_payload: {} },
      { onConflict: "id", ignoreDuplicates: true }
    );

  await supabaseServer
    .from(cfg.stateTable)
    .update({ date_kst: today, settled: false, last_fetched_at: null })
    .eq("id", 1)
    .neq("date_kst", today);

  const { data: acquired } = await supabaseServer
    .from(cfg.stateTable)
    .update({ last_fetched_at: nowIso })
    .eq("id", 1)
    .eq("date_kst", today)
    .eq("settled", false)
    .or(`last_fetched_at.is.null,last_fetched_at.lt.${throttleCutoff}`)
    .select()
    .maybeSingle();

  if (!acquired) {
    const { data: cur } = await supabaseServer
      .from(cfg.stateTable)
      .select("settled, date_kst")
      .eq("id", 1)
      .maybeSingle();
    if (!cur) return { ok: false, error: "state_missing" };
    if (cur.settled && cur.date_kst === today) return { ok: true, settled: true, changed: false };
    return { ok: true, settled: false, changed: false, throttled: true };
  }

  let apiJson: { ok?: boolean; items?: Array<{ name: string; status: string }> };
  try {
    const res = await fetch(cfg.apiUrl, { cache: "no-store" });
    if (!res.ok) {
      await supabaseServer.from(cfg.stateTable).update({ last_fetched_at: null }).eq("id", 1);
      return { ok: false, error: `upstream_${res.status}` };
    }
    apiJson = await res.json();
  } catch {
    await supabaseServer.from(cfg.stateTable).update({ last_fetched_at: null }).eq("id", 1);
    return { ok: false, error: "fetch_failed" };
  }

  if (apiJson.ok === false) {
    await supabaseServer.from(cfg.stateTable).update({ last_fetched_at: null }).eq("id", 1);
    return { ok: false, error: "upstream_not_ok" };
  }

  const mapped: Record<string, string> = {};
  for (const item of apiJson.items ?? []) {
    const stripped = stripSomethingPrefix(item.name);
    const key = cfg.nameMap[stripped];
    if (!key) {
      console.warn("[something] unmatched name:", item.name);
      continue;
    }
    mapped[key] = item.status;
  }

  if (Object.keys(mapped).length === 0) {
    await supabaseServer.from(cfg.stateTable).update({ last_fetched_at: null }).eq("id", 1);
    return { ok: false, error: "empty_payload" };
  }

  const prev = (acquired.last_payload ?? {}) as Record<string, string>;
  const hasPrev = Object.keys(prev).length > 0;
  const diff = !hasPrev || Object.entries(mapped).some(([k, v]) => prev[k] !== v);

  if (diff) {
    const prices: Record<string, number> = {};
    for (const [key, raw] of Object.entries(mapped)) {
      const n = parsePriceFromStatus(raw);
      if (n !== null) prices[key] = n;
    }

    const kstMidnightUtc = new Date(`${today}T00:00:00+09:00`).toISOString();
    const { data: latest } = await supabaseServer
      .from(cfg.pricesTable)
      .select("prices")
      .gte("updated_at", kstMidnightUtc)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latest && pricesEqual(latest.prices as Record<string, number>, prices)) {
      await supabaseServer
        .from(cfg.stateTable)
        .update({ settled: true, last_payload: mapped })
        .eq("id", 1);
      return { ok: true, settled: true, changed: false };
    }

    const { error: insertErr } = await supabaseServer
      .from(cfg.pricesTable)
      .insert({ reporter_id: cfg.profileId, prices, prices_raw: mapped });

    if (insertErr) return { ok: false, error: insertErr.message };

    const settled = hasPrev;
    await supabaseServer
      .from(cfg.stateTable)
      .update({ settled, last_payload: mapped })
      .eq("id", 1);

    return { ok: true, settled, changed: true };
  }

  await supabaseServer
    .from(cfg.stateTable)
    .update({ last_payload: mapped })
    .eq("id", 1);

  return { ok: true, settled: false, changed: false };
}

export const CRAFTS_SYNC_CONFIG = {
  apiUrl: "https://some-thing.online/public/api/status?category=%EA%B3%B5%EC%98%88%ED%92%88",
  stateTable: "something_crafts_state",
  pricesTable: "fisher_craft_prices",
} as const;

export const COOKS_SYNC_CONFIG = {
  apiUrl: "https://some-thing.online/public/api/status?category=%EC%9A%94%EB%A6%AC",
  stateTable: "something_cooks_state",
  pricesTable: "farmer_cook_prices",
} as const;

const SNAPSHOT_URL = "https://some-thing.online/public/api/snapshot";

type SnapshotItem = { name: string; status: string; detectedAt?: string };
type SnapshotMarket = { ok?: boolean; category: string; detectedAt?: string | null; items?: SnapshotItem[] };
type SnapshotResponse = { ok?: boolean; market?: SnapshotMarket[] };

export type SnapshotSyncResult = SomethingSyncResult & {
  sea?: { ok: boolean; upserted?: number; error?: string };
};

type SnapshotSyncArgs = {
  craftConfig: SomethingSyncConfig;
  seaNameMap: Record<string, string>;
  seaStatusTable: string;
};

export async function syncFromSnapshot(args: SnapshotSyncArgs): Promise<SnapshotSyncResult> {
  const { craftConfig: cfg, seaNameMap, seaStatusTable } = args;
  const today = kstToday();
  const nowIso = new Date().toISOString();
  const throttleCutoff = new Date(Date.now() - THROTTLE_MS).toISOString();

  await supabaseServer
    .from(cfg.stateTable)
    .upsert(
      { id: 1, date_kst: today, settled: false, last_fetched_at: null, last_payload: {} },
      { onConflict: "id", ignoreDuplicates: true }
    );

  await supabaseServer
    .from(cfg.stateTable)
    .update({ date_kst: today, settled: false, last_fetched_at: null })
    .eq("id", 1)
    .neq("date_kst", today);

  const { data: acquired } = await supabaseServer
    .from(cfg.stateTable)
    .update({ last_fetched_at: nowIso })
    .eq("id", 1)
    .eq("date_kst", today)
    .eq("settled", false)
    .or(`last_fetched_at.is.null,last_fetched_at.lt.${throttleCutoff}`)
    .select()
    .maybeSingle();

  if (!acquired) {
    const { data: cur } = await supabaseServer
      .from(cfg.stateTable)
      .select("settled, date_kst")
      .eq("id", 1)
      .maybeSingle();
    if (!cur) return { ok: false, error: "state_missing" };

    const { count: seaCount } = await supabaseServer
      .from(seaStatusTable)
      .select("area_id", { count: "exact", head: true });
    let bootstrapSea: { ok: boolean; upserted?: number; error?: string } | undefined;
    if ((seaCount ?? 0) === 0) {
      bootstrapSea = await fetchSnapshotAndUpsertSeaOnly(seaNameMap, seaStatusTable);
    }

    if (cur.settled && cur.date_kst === today) {
      return { ok: true, settled: true, changed: false, sea: bootstrapSea };
    }
    return { ok: true, settled: false, changed: false, throttled: true, sea: bootstrapSea };
  }

  let apiJson: SnapshotResponse;
  try {
    const res = await fetch(SNAPSHOT_URL, { cache: "no-store" });
    if (!res.ok) {
      await supabaseServer.from(cfg.stateTable).update({ last_fetched_at: null }).eq("id", 1);
      return { ok: false, error: `upstream_${res.status}` };
    }
    apiJson = await res.json();
  } catch {
    await supabaseServer.from(cfg.stateTable).update({ last_fetched_at: null }).eq("id", 1);
    return { ok: false, error: "fetch_failed" };
  }

  if (apiJson.ok === false) {
    await supabaseServer.from(cfg.stateTable).update({ last_fetched_at: null }).eq("id", 1);
    return { ok: false, error: "upstream_not_ok" };
  }

  const market = apiJson.market ?? [];
  const craftCategory = market.find((m) => m.category === "공예품");
  const seaCategory = market.find((m) => m.category === "해역");

  const seaResult = await upsertSeaStatus(seaCategory, seaNameMap, seaStatusTable);

  const craftItems = craftCategory?.items ?? [];
  const mapped: Record<string, string> = {};
  for (const item of craftItems) {
    const stripped = stripSomethingPrefix(item.name);
    const key = cfg.nameMap[stripped];
    if (!key) {
      console.warn("[something] unmatched craft name:", item.name);
      continue;
    }
    mapped[key] = item.status;
  }

  if (Object.keys(mapped).length === 0) {
    await supabaseServer.from(cfg.stateTable).update({ last_fetched_at: null }).eq("id", 1);
    return { ok: false, error: "empty_payload", sea: seaResult };
  }

  const prev = (acquired.last_payload ?? {}) as Record<string, string>;
  const hasPrev = Object.keys(prev).length > 0;
  const diff = !hasPrev || Object.entries(mapped).some(([k, v]) => prev[k] !== v);

  if (diff) {
    const prices: Record<string, number> = {};
    for (const [key, raw] of Object.entries(mapped)) {
      const n = parsePriceFromStatus(raw);
      if (n !== null) prices[key] = n;
    }

    const kstMidnightUtc = new Date(`${today}T00:00:00+09:00`).toISOString();
    const { data: latest } = await supabaseServer
      .from(cfg.pricesTable)
      .select("prices")
      .gte("updated_at", kstMidnightUtc)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latest && pricesEqual(latest.prices as Record<string, number>, prices)) {
      await supabaseServer
        .from(cfg.stateTable)
        .update({ settled: true, last_payload: mapped })
        .eq("id", 1);
      return { ok: true, settled: true, changed: false, sea: seaResult };
    }

    const { error: insertErr } = await supabaseServer
      .from(cfg.pricesTable)
      .insert({ reporter_id: cfg.profileId, prices, prices_raw: mapped });

    if (insertErr) return { ok: false, error: insertErr.message, sea: seaResult };

    const settled = hasPrev;
    await supabaseServer
      .from(cfg.stateTable)
      .update({ settled, last_payload: mapped })
      .eq("id", 1);

    return { ok: true, settled, changed: true, sea: seaResult };
  }

  await supabaseServer
    .from(cfg.stateTable)
    .update({ last_payload: mapped })
    .eq("id", 1);

  return { ok: true, settled: false, changed: false, sea: seaResult };
}

async function fetchSnapshotAndUpsertSeaOnly(
  nameMap: Record<string, string>,
  table: string,
): Promise<{ ok: boolean; upserted?: number; error?: string }> {
  try {
    const res = await fetch(SNAPSHOT_URL, { cache: "no-store" });
    if (!res.ok) return { ok: false, error: `upstream_${res.status}` };
    const apiJson = (await res.json()) as SnapshotResponse;
    if (apiJson.ok === false) return { ok: false, error: "upstream_not_ok" };
    const seaCategory = (apiJson.market ?? []).find((m) => m.category === "해역");
    return await upsertSeaStatus(seaCategory, nameMap, table);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "bootstrap_failed" };
  }
}

async function upsertSeaStatus(
  seaCategory: SnapshotMarket | undefined,
  nameMap: Record<string, string>,
  table: string,
): Promise<{ ok: boolean; upserted?: number; error?: string }> {
  try {
    const items = seaCategory?.items ?? [];
    if (items.length === 0) return { ok: false, error: "empty_sea_payload" };

    const rows: { area_id: string; status: string; detected_at: string; updated_at: string }[] = [];
    const now = new Date().toISOString();
    for (const item of items) {
      const areaId = nameMap[item.name.trim()];
      if (!areaId) {
        console.warn("[something] unmatched sea name:", item.name);
        continue;
      }
      rows.push({
        area_id: areaId,
        status: item.status,
        detected_at: item.detectedAt ?? seaCategory?.detectedAt ?? now,
        updated_at: now,
      });
    }

    if (rows.length === 0) return { ok: false, error: "no_mapped_sea" };

    const { error } = await supabaseServer
      .from(table)
      .upsert(rows, { onConflict: "area_id" });

    if (error) return { ok: false, error: error.message };
    return { ok: true, upserted: rows.length };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "sea_upsert_failed" };
  }
}

export const SEA_STATUS_TABLE = "fisher_sea_status";

export const COOK_RESET_DAYS_KST = [1, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30];

export function kstDayOfMonth(): number {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).getUTCDate();
}

export function isCookResetDay(): boolean {
  return COOK_RESET_DAYS_KST.includes(kstDayOfMonth());
}
