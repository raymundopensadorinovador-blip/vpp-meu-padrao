-- TIM-01 pilot draft. Do NOT execute in production until project, consent,
-- ethics, data retention and permissions are reviewed and approved.
begin;
create table public.map_tim01_enrollments (
  participant_id uuid primary key references auth.users(id) on delete cascade,
  active boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.map_tim01_enrollments enable row level security;
revoke all on public.map_tim01_enrollments from public, anon, authenticated;
grant select on public.map_tim01_enrollments to authenticated;
create policy tim01_enrollment_self on public.map_tim01_enrollments for select to authenticated
using ((select auth.uid()) = participant_id);

create table public.map_tim01_attempts (
  id uuid primary key,
  participant_id uuid not null references public.map_tim01_enrollments(participant_id) on delete cascade,
  version text not null check (version = 'TIM-01/1.0'),
  consent_version text not null check (consent_version = 'pilot-1'),
  adult_confirmed boolean not null check (adult_confirmed),
  consent_confirmed boolean not null check (consent_confirmed),
  answers text[] not null check (
    array_ndims(answers) = 1 and array_lower(answers,1) = 1
    and cardinality(answers) = 16 and array_position(answers, null) is null
    and answers <@ array['A','B','C','D','E','X']::text[]
  ),
  started_at timestamptz not null,
  submitted_at timestamptz not null default now()
);
alter table public.map_tim01_attempts enable row level security;
revoke all on public.map_tim01_attempts from public, anon, authenticated;
grant select (id, participant_id, version, consent_version, adult_confirmed, consent_confirmed, answers, started_at, submitted_at)
  on public.map_tim01_attempts to authenticated;
grant insert (id, participant_id, version, consent_version, adult_confirmed, consent_confirmed, answers, started_at)
  on public.map_tim01_attempts to authenticated;
create policy tim01_attempt_self_read on public.map_tim01_attempts for select to authenticated
using ((select auth.uid()) = participant_id);
create policy tim01_attempt_self_insert on public.map_tim01_attempts for insert to authenticated
with check ((select auth.uid()) = participant_id and exists (
  select 1 from public.map_tim01_enrollments e
  where e.participant_id = (select auth.uid()) and e.active
) and started_at <= now() + interval '5 minutes' and started_at >= now() - interval '1 day');
create index map_tim01_attempts_participant_idx on public.map_tim01_attempts(participant_id, submitted_at desc);

-- No therapist-wide or anonymous read access. No browser access to the research key.
-- Research dashboard/consent-specific permissions must be reviewed separately.
commit;
