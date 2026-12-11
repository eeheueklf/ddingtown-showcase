# ddingtown-showcase

[띵타운](https://ddingtown.vercel.app/)(띵타이쿤 게임 유틸리티 사이트)의 핵심 코드를 모은 레포입니다.

- 띵타운은 1인으로 기획·개발·운영하는 서비스입니다. 2026.05 공개 후 운영 중이며 일 평균 방문자는 약 400명입니다.
- 전체 레포는 비공개입니다. 이 레포에는 설명하고 싶은 부분만 옮겼습니다.
- 스택: Next.js(App Router), TypeScript, Supabase(PostgreSQL, Auth), Vercel(Cron), Cloudflare R2

## 구성

| 폴더 | 내용 | 실행 |
|---|---|---|
| [`ilp/`](ilp) | 아이템 제작 계산기의 정수계획법(ILP) 엔진과 검증 벤치마크 | 가능 (`cd ilp && npm i && npm run bench:accuracy`) |
| [`excerpts/`](excerpts) | 서버 라우트, Cron 동기화, DB 마이그레이션, 저장 동기화 코드 발췌 | 읽기용 (원본 레포의 다른 모듈을 import) |

## ilp/ 요약

- 기존 반올림 방식은 게임 규칙(2개 단위 제작, 재료 공유)을 지키지 못해 최적이 아니거나 실행할 수 없는 계획을 추천
- 게임 규칙을 제약 조건으로 넣은 ILP 모델로 교체: 최적해 비율 11% → 100%, 실행 불가능한 계획 89건(8.9%) → 0건(유저 대부분이 쓰는 설정 기준, 무작위 입력 1,000건, 시드 고정), 완전탐색 최적값과 1,000건 모두 일치, 계산 시간 평균 0.6ms·최대 31ms
  - 계산 시간은 비공개 원본 레포에서 250ms 시간 제한이 걸린 실제 앱 경로로 잰 값입니다(Node 22, Ryzen 5 5600G). 아래 `ilp/`의 실행 시간 표는 이 레포의 솔버만 잰 값이라 수치가 다릅니다.
- 자세한 내용: [ilp/README.md](ilp/README.md)

## excerpts/ 요약

- **외부 시세 정기 동기화**: Vercel Cron이 하루 한 번 호출하고, `CRON_SECRET` Bearer 토큰으로 외부 호출을 막음. 상태 테이블의 조건부 UPDATE를 잠금처럼 써서 동시에 두 번 가져오지 않음
- **로그인 사용자 전용 API**: 서버 라우트에서 `auth.getUser()`로 사용자를 확인한 뒤 외부 API 호출
- **유저 시세 제보 DB 설계**: CHECK 제약으로 입력 검증, RLS로 본인 이름으로만 제보, 인덱스와 윈도 함수(`lag`, `row_number`) RPC로 최신가·추이 조회
- **설정 저장 동기화**: 1500ms Debounce로 저장 요청을 묶고, 페이지를 떠날 때는 `keepalive` 요청으로 남은 변경을 저장
- **점검하다 발견하고 고친 보안 문제**: 인증 신청 RLS의 승인 우회, 브라우저에 노출된 Discord webhook, 로그인 콜백 open redirect를 찾아 운영에서 수정
- 자세한 내용: [excerpts/README.md](excerpts/README.md)
