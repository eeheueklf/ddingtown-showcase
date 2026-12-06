import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// 명예의 전당 신청 Discord 알림.
// webhook 주소는 서버 전용 환경 변수로만 읽고, 메시지는 클라이언트가 보낸 내용이 아니라 DB에 저장된 값으로 만든다.
// 본인이 방금 만든 신청에 대해서만 알림을 보낼 수 있다.

const NOTIFY_WINDOW_MS = 2 * 60 * 1000;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { id?: unknown } | null;
  if (typeof body?.id !== "string") {
    return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });
  }
  const id = body.id;

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) =>
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
      },
    }
  );
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const { data: row } = await supabase
    .from("item_verifications")
    .select("profile_id, item_type, level, comment, image_url, created_at")
    .eq("id", id)
    .single();
  const isRecent = row && Date.now() - new Date(row.created_at).getTime() < NOTIFY_WINDOW_MS;
  if (!row || row.profile_id !== user.id || !isRecent) {
    return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  }

  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    console.error("[hof/notify] DISCORD_WEBHOOK_URL missing");
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 500 });
  }

  const [{ data: profile }, { data: prev }] = await Promise.all([
    supabase.from("profiles").select("name, minecraft_id, nickname, discord_id").eq("id", user.id).single(),
    supabase.from("item_verifications").select("status").eq("profile_id", user.id).neq("id", id),
  ]);
  const prevRows: { status: string }[] = prev ?? [];
  const approved = prevRows.filter((v) => v.status === "approved").length;
  const pending = prevRows.filter((v) => v.status === "pending").length;
  const userTag = prevRows.length > 0 ? `기존 유저 (승인 ${approved}개, 대기 ${pending}개)` : `🆕 신규 유저`;

  const content =
    `🔔 **새로운 공유 신청 도착!**\n` +
    `**유저**: ${profile?.name || "알 수 없음"} (${profile?.minecraft_id || "ID 없음"}) — ${userTag}\n` +
    `**mc_id**: ${profile?.minecraft_id || "없음"}\n` +
    `**한글닉**: ${profile?.nickname || "없음"}\n` +
    `**discord_id**: ${profile?.discord_id || "없음"}\n` +
    `**아이템**: ${row.item_type}\n` +
    `**강화 수치**: +${row.level}\n` +
    `**코멘트**: ${row.comment || "없음"}\n` +
    `[이미지 확인하기](${row.image_url})`;

  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  });
  if (!res.ok) {
    console.error(`[hof/notify] discord ${res.status}`);
    return NextResponse.json({ ok: false, error: "discord_failed" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
