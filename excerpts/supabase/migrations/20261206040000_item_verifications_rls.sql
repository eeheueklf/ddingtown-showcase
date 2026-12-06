-- item_verifications RLS 정리
-- 문제: INSERT 정책이 profile_id만 검사해서, 유저가 status = 'approved'로 직접 넣으면 승인 없이 명예의 전당에 올라갈 수 있었음
--       (permissive 정책은 OR로 합쳐지므로 다른 정책이 pending을 요구해도 소용없음)
-- 변경: 유저는 본인 이름의 pending 신청만 만들고, pending 상태에서만 고치거나 지울 수 있음. 승인·반려는 관리자만.

begin;

-- 중복이거나 너무 넓은 정책 제거
drop policy if exists "Allow authenticated users to insert their own verifications" on public.item_verifications;
drop policy if exists "Authenticated users can create their own verification" on public.item_verifications;
drop policy if exists "Users can modify/delete their own pending verification" on public.item_verifications;
drop policy if exists "Anyone can view approved item verifications" on public.item_verifications;

-- INSERT: 본인 이름으로, pending 상태로만
create policy "Users can create own pending verification"
  on public.item_verifications for insert
  to authenticated
  with check (
    auth.uid() = profile_id
    and status = 'pending'
    and rejection_reason is null
  );

-- UPDATE: 본인의 pending 신청만, 수정 후에도 pending 유지
create policy "Users can update own pending verification"
  on public.item_verifications for update
  to authenticated
  using (auth.uid() = profile_id and status = 'pending')
  with check (
    auth.uid() = profile_id
    and status = 'pending'
    and rejection_reason is null
  );

-- DELETE: 본인의 pending 신청만
create policy "Users can delete own pending verification"
  on public.item_verifications for delete
  to authenticated
  using (auth.uid() = profile_id and status = 'pending');

-- 유지하는 정책
--   "Admin can update any verification"  (관리자만 승인·반려)
--   "Admin can delete any verification"
--   "Admin can view everything"
--   "Anyone can view approved verifications"
--   "Users can view their own verifications regardless of status"

commit;
