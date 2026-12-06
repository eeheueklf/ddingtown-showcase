import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

// 관리자 계정. Supabase RLS의 "Admin can ..." 정책과 같은 id
const ADMIN_USER_ID = "b4ddea8d-fdfc-4fd5-bbd0-d63a6741c404";

// 데이터는 RLS가 막고, 이 레이아웃은 관리자가 아니면 페이지 자체를 보여 주지 않는다.
export default async function AdminVerifyLayout({ children }: { children: React.ReactNode }) {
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
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.id !== ADMIN_USER_ID) notFound();

  return <>{children}</>;
}
