-- 도크 앤 고 앱 후기: 단일 테이블 (eunseo/spec/data-security-spec.md 1절)
-- Supabase 대시보드 → SQL Editor에 붙여 넣고 Run
create table if not exists public.app_reviews (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  lang       text not null check (lang in ('ko','en','ja','zh')),
  stars      smallint not null check (stars between 1 and 5),
  comment    text check (char_length(comment) <= 300)   -- 후기 글이 없으면 null
);

-- RLS 켜기 (data-security-spec.md 3절)
alter table public.app_reviews enable row level security;

create policy "anon read" on public.app_reviews
  for select to anon using (true);

create policy "anon write" on public.app_reviews
  for insert to anon
  with check (stars between 1 and 5
              and (comment is null or char_length(comment) <= 300));
-- update·delete 정책은 만들지 않음 → 막힘

-- 권한: 읽기·쓰기만 주고, 수정·삭제는 권한에서도 뺌
grant usage on schema public to anon;
grant select, insert on public.app_reviews to anon;
revoke update, delete, truncate on public.app_reviews from anon;
