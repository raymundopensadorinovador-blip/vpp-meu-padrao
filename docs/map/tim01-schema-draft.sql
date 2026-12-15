revoke update on public.therapist_patient_links from public, anon, authenticated;
grant update (status,ended_reason,ended_note,ended_at) on public.therapist_patient_links to authenticated;
create function public.map_guard_link_client_update() returns trigger language plpgsql security invoker set search_path = '' as 'begin
if current_user in (''authenticated'',''anon'') and (old.therapist_id is distinct from new.therapist_id or old.patient_id is distinct from new.patient_id or old.id is distinct from new.id or old.created_at is distinct from new.created_at or new.status not in (''encerrado'',''ended'',''inactive'')) then raise exception ''link_update_not_permitted'' using errcode = ''42501''; end if;
return new;
end;';
revoke all on function public.map_guard_link_client_update() from public, anon, authenticated;
create trigger map_guard_link_client_update before update on public.therapist_patient_links for each row execute function public.map_guard_link_client_update();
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
  share_with_linked_therapists boolean not null default false,
  started_at timestamptz not null,
  submitted_at timestamptz not null default now()
);
alter table public.map_tim01_attempts enable row level security;
revoke all on public.map_tim01_attempts from public, anon, authenticated;
grant select (id, participant_id, version, consent_version, adult_confirmed, consent_confirmed, answers, started_at, submitted_at, share_with_linked_therapists)
  on public.map_tim01_attempts to authenticated;
grant insert (id, participant_id, version, consent_version, adult_confirmed, consent_confirmed, answers, started_at, share_with_linked_therapists)
  on public.map_tim01_attempts to authenticated;
create policy tim01_attempt_self_read on public.map_tim01_attempts for select to authenticated
using ((select auth.uid()) = participant_id);
create policy tim01_attempt_self_insert on public.map_tim01_attempts for insert to authenticated
with check ((select auth.uid()) = participant_id and exists (
  select 1 from public.map_tim01_enrollments e
  where e.participant_id = (select auth.uid()) and e.active
) and started_at <= now() + interval '5 minutes' and started_at >= now() - interval '1 day');
create index map_tim01_attempts_participant_idx on public.map_tim01_attempts(participant_id, submitted_at desc);

create policy tim01_attempt_linked_therapist_read on public.map_tim01_attempts for select to authenticated
using (share_with_linked_therapists and exists (select 1 from public.therapist_patient_links l where l.patient_id = map_tim01_attempts.participant_id and l.therapist_id = (select auth.uid()) and l.status = 'ativo'));
-- Owner may only revoke sharing; answer content remains immutable.
grant update (share_with_linked_therapists) on public.map_tim01_attempts to authenticated;
create policy tim01_attempt_owner_revoke
on public.map_tim01_attempts for update to authenticated
using ((select auth.uid()) = participant_id)
with check ((select auth.uid()) = participant_id and not share_with_linked_therapists);
-- No access for unrelated therapists, no anonymous read, no public research key.
-- Verify access under patient, linked therapist, unrelated therapist and ended link.
-- Research dashboard/consent-specific permissions must be reviewed separately.