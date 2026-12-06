// app/auth/callback/route.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url) // 전체 URL 객체 생성
  const code = requestUrl.searchParams.get('code')
  const next = requestUrl.searchParams.get('next') ?? '/'
  if (code) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: (cookiesToSet) => cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
        },
      }
    )
    
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // next가 외부 주소(https://evil.com, //evil.com, /\evil.com 등)면 홈으로 보낸다 (open redirect 방지)
      const target = new URL(next, requestUrl.origin)
      const safe = target.origin === requestUrl.origin ? target : new URL('/', requestUrl.origin)
      return NextResponse.redirect(safe)
    }
    
    // 에러 로그 확인용 (터미널에 찍힘)
    console.error('Auth error:', error)
  }

  // 실패 시 에러 페이지로 이동
  return NextResponse.redirect(new URL('/auth/auth-code-error', requestUrl.origin))
}