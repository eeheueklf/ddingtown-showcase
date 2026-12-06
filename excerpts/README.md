# excerpts

띵타운 비공개 레포에서 옮긴 코드 발췌입니다. 경로는 원본 레포와 같습니다. 원본의 다른 모듈(`@/lib/data/*`, `@/lib/utils/*`, Supabase 클라이언트 등)을 import하므로 이 폴더만으로는 실행되지 않습니다.

## 1. 외부 시세 정기 동기화 (Vercel Cron)

| 파일 | 내용 |
|---|---|
| [`vercel.json`](vercel.json) | 하루 한 번 동기화 라우트 2개를 호출하는 Cron 설정 |
| [`app/api/cron/crafts-sync/route.ts`](app/api/cron/crafts-sync/route.ts) | 공예품 시세 동기화. `Authorization: Bearer ${CRON_SECRET}`가 아니면 401 |
| [`app/api/cron/cooks-sync/route.ts`](app/api/cron/cooks-sync/route.ts) | 요리 시세 동기화. 게임의 초기화 날짜에만 실행 |
| [`lib/server/something-sync.ts`](lib/server/something-sync.ts) | 동기화 본체 |
| [`shared/service/supabase-server-client.ts`](shared/service/supabase-server-client.ts) | service role 키를 쓰는 서버 전용 클라이언트. `server-only`로 브라우저 번들에 들어가지 않게 막음 |

`something-sync.ts`에서 볼 부분:

- **조건부 UPDATE로 잠금**: `last_fetched_at`이 비어 있거나 오래된 경우에만 갱신에 성공하도록 해서, 같은 시점에 들어온 요청 중 하나만 외부 API를 호출함
- **실패하면 잠금 해제**: 외부 API 오류, 빈 응답이면 `last_fetched_at`을 되돌려 다음 호출이 다시 시도하게 함
- **바뀐 값만 저장**: 직전 응답과 비교해 달라졌을 때만 가격 테이블을 갱신하고, 하루 시세가 확정되면 `settled`로 표시해 더 이상 호출하지 않음
- 날짜는 한국 시간(KST) 기준으로 계산

## 2. 로그인 사용자 전용 API (Route Handler)

| 파일 | 내용 |
|---|---|
| [`app/api/market/crafts/refresh/route.ts`](app/api/market/crafts/refresh/route.ts) | 로그인한 사용자만 시세 갱신을 요청할 수 있음 (`auth.getUser()`) |
| [`app/api/minecraft/uuid/route.ts`](app/api/minecraft/uuid/route.ts) | 마인크래프트 닉네임 형식을 정규식으로 검사하고, 로그인 사용자만 외부 API로 UUID 조회 |

## 3. 설정 저장 동기화

| 파일 | 내용 |
|---|---|
| [`shared/hooks/use-job-config-sync.ts`](shared/hooks/use-job-config-sync.ts) | 스킬트리 등 직업별 설정이 바뀌면 1500ms Debounce 후 저장. `pagehide`, `visibilitychange`에서 대기 중인 저장을 바로 보냄 |
| [`shared/service/job-config-service.ts`](shared/service/job-config-service.ts) | Supabase upsert. 페이지를 떠나는 중에는 `fetch(..., { keepalive: true })`로 REST API를 직접 호출해 요청이 끊기지 않게 함 |

## 4. 유저 시세 제보 DB 설계 (Supabase 마이그레이션)

유저가 각인석 시세를 제보하면 최신가, 직전가 대비 변화, 최근 추이를 보여 주는 기능의 DB 쪽 코드입니다.

| 파일 | 내용 |
|---|---|
| [`20261205000000_inscription_price_reports.sql`](supabase/migrations/20261205000000_inscription_price_reports.sql) | 제보 테이블, 인덱스, RLS, 최신가·제보자 순위 RPC |
| [`20261206000000_inscription_prices_prev_price.sql`](supabase/migrations/20261206000000_inscription_prices_prev_price.sql) | `lag()` 윈도 함수로 직전 가격을 함께 반환 |
| [`20261206010000_inscription_price_sparklines.sql`](supabase/migrations/20261206010000_inscription_price_sparklines.sql) | `row_number()`로 아이템별 최근 N건을 뽑아 추이 배열 반환 |
| [`20261206020000_inscription_price_soul_contract.sql`](supabase/migrations/20261206020000_inscription_price_soul_contract.sql) | 새 아이템 종류에 맞춰 CHECK 제약 변경 |
| [`20261206030000_inscription_price_rate_limit.sql`](supabase/migrations/20261206030000_inscription_price_rate_limit.sql) | 같은 사용자가 같은 아이템을 1분 안에 다시 제보하지 못하게 INSERT 정책 변경 |

볼 부분:

- **입력 검증을 DB에서**: `item_key`는 정규식 CHECK, `price`는 범위 CHECK로 잘못된 값이 저장되지 않게 함
- **RLS**: 조회는 누구나, 추가는 로그인 사용자가 자기 이름(`reporter_id = auth.uid()`)으로만 가능. `reporter_id` 기본값도 `auth.uid()`
- **조회 성능**: `(item_key, created_at desc)` 인덱스와 `distinct on`으로 아이템별 최신 제보 한 건을 가져옴
- **집계를 RPC로**: 최신가, 직전가, 추이, 제보자 순위를 SQL 함수로 만들어 클라이언트는 한 번만 호출
- **도배 방지를 DB에서**: INSERT 정책에서 같은 사용자·같은 아이템의 1분 이내 제보가 있으면 막음. 클라이언트를 거치지 않고 API를 직접 호출해도 적용되고, `created_at = now()`로 시각을 조작해 제한을 피하지 못하게 함
  - 한계: 정책 검사는 각 트랜잭션의 스냅샷 기준이라, 거의 동시에 들어온 두 요청은 서로를 보지 못해 둘 다 통과할 수 있음. 엄격하게 막으려면 `(reporter_id, item_key, 분 단위 시각)` unique 제약이나 함수 안에서 `pg_advisory_xact_lock`으로 잠근 뒤 검사해야 함. 시세 제보는 중복 1건의 피해가 작아 지금 방식을 유지

## 5. 점검하다 발견하고 고친 보안 문제 (2026-12-06)

이 레포를 공개하려고 코드를 다시 읽다가 찾은 문제입니다. 운영 서비스에 고쳐서 배포했고, 마이그레이션은 운영 DB 적용까지 확인했습니다.

| 파일 | 문제 → 수정 |
|---|---|
| [`20261206040000_item_verifications_rls.sql`](supabase/migrations/20261206040000_item_verifications_rls.sql) | **승인 우회**: 인증 신청 INSERT 정책이 `auth.uid() = profile_id`만 검사. permissive 정책은 OR로 합쳐지므로 다른 정책이 pending을 요구해도 소용없었고, API를 직접 호출해 `status = 'approved'`로 넣으면 관리자 승인 없이 노출될 수 있었음 → 유저는 본인 이름의 pending 신청만 생성·수정·삭제, 승인·반려는 관리자만. 대시보드에서 쌓인 중복 정책도 정리 |
| [`app/api/hof/notify/route.ts`](app/api/hof/notify/route.ts) | **Webhook 주소 노출**: Discord webhook을 `NEXT_PUBLIC_` 환경 변수로 브라우저에서 호출해, 번들에서 주소를 꺼내 누구나 채널에 메시지를 보낼 수 있었음 → Route Handler로 옮기고 서버 전용 변수 사용, 기존 webhook 폐기. 메시지는 클라이언트 입력이 아니라 DB에 저장된 값으로 만들고, 로그인한 본인이 2분 안에 만든 신청에만 알림 |
| [`app/(home)/(admin)/verify/layout.tsx`](<app/(home)/(admin)/verify/layout.tsx>) | 관리자 페이지에 화면 단 검사가 없었음(데이터는 RLS로 막혀 있었음) → 서버에서 관리자가 아니면 404 |
| [`app/auth/callback/route.ts`](app/auth/callback/route.ts) | **open redirect**: 로그인 후 `next` 파라미터로 받은 주소로 검사 없이 이동 → 이동할 주소의 origin이 사이트와 다르면 홈으로 |

남은 점검: 이미지 저장소(Storage 버킷) 정책.
