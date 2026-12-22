-- Defense in depth for private relationships. RLS limits visible rows, while these
-- triggers also guarantee that every referenced parent belongs to the same user.

create or replace function public.enforce_private_reference_ownership()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_owner uuid;
  v_planning uuid;
begin
  if tg_table_name = 'habit_completions' then
    select user_id into v_owner from public.habits where id = new.habit_id;
    if v_owner is distinct from new.user_id then raise exception 'habit_owner_mismatch'; end if;

  elsif tg_table_name = 'plannings' then
    if new.goal_id is not null then
      select user_id into v_owner from public.goals where id = new.goal_id;
      if v_owner is distinct from new.user_id then raise exception 'goal_owner_mismatch'; end if;
    end if;
    if new.account_id is not null then
      select user_id into v_owner from public.financial_accounts where id = new.account_id;
      if v_owner is distinct from new.user_id then raise exception 'account_owner_mismatch'; end if;
    end if;

  elsif tg_table_name in ('planning_sources', 'planning_periods', 'planning_revisions') then
    select user_id into v_owner from public.plannings where id = new.planning_id;
    if v_owner is distinct from new.user_id then raise exception 'planning_owner_mismatch'; end if;

  elsif tg_table_name = 'planning_period_allocations' then
    select user_id into v_owner from public.plannings where id = new.planning_id;
    if v_owner is distinct from new.user_id then raise exception 'planning_owner_mismatch'; end if;
    select user_id, planning_id into v_owner, v_planning from public.planning_periods where id = new.period_id;
    if v_owner is distinct from new.user_id or v_planning is distinct from new.planning_id then raise exception 'period_owner_mismatch'; end if;
    select user_id, planning_id into v_owner, v_planning from public.planning_sources where id = new.source_id;
    if v_owner is distinct from new.user_id or v_planning is distinct from new.planning_id then raise exception 'source_owner_mismatch'; end if;

  elsif tg_table_name = 'planning_entries' then
    select user_id into v_owner from public.plannings where id = new.planning_id;
    if v_owner is distinct from new.user_id then raise exception 'planning_owner_mismatch'; end if;
    select user_id, planning_id into v_owner, v_planning from public.planning_periods where id = new.period_id;
    if v_owner is distinct from new.user_id or v_planning is distinct from new.planning_id then raise exception 'period_owner_mismatch'; end if;
    select user_id, planning_id into v_owner, v_planning from public.planning_sources where id = new.source_id;
    if v_owner is distinct from new.user_id or v_planning is distinct from new.planning_id then raise exception 'source_owner_mismatch'; end if;
    if new.transaction_id is not null then
      select user_id into v_owner from public.financial_transactions where id = new.transaction_id;
      if v_owner is distinct from new.user_id then raise exception 'transaction_owner_mismatch'; end if;
    end if;

  elsif tg_table_name = 'planning_processes' then
    select user_id into v_owner from public.plannings where id = new.planning_id;
    if v_owner is distinct from new.user_id then raise exception 'planning_owner_mismatch'; end if;
    if new.parent_id is not null then
      if new.parent_id = new.id then raise exception 'process_parent_cycle'; end if;
      select user_id, planning_id into v_owner, v_planning from public.planning_processes where id = new.parent_id;
      if v_owner is distinct from new.user_id or v_planning is distinct from new.planning_id then raise exception 'process_parent_owner_mismatch'; end if;
    end if;
  end if;

  return new;
end;
$$;

create trigger habit_completions_private_references
before insert or update on public.habit_completions
for each row execute function public.enforce_private_reference_ownership();

create trigger plannings_private_references
before insert or update on public.plannings
for each row execute function public.enforce_private_reference_ownership();

create trigger planning_sources_private_references
before insert or update on public.planning_sources
for each row execute function public.enforce_private_reference_ownership();

create trigger planning_periods_private_references
before insert or update on public.planning_periods
for each row execute function public.enforce_private_reference_ownership();

create trigger planning_allocations_private_references
before insert or update on public.planning_period_allocations
for each row execute function public.enforce_private_reference_ownership();

create trigger planning_entries_private_references
before insert or update on public.planning_entries
for each row execute function public.enforce_private_reference_ownership();

create trigger planning_revisions_private_references
before insert or update on public.planning_revisions
for each row execute function public.enforce_private_reference_ownership();

create trigger planning_processes_private_references
before insert or update on public.planning_processes
for each row execute function public.enforce_private_reference_ownership();

-- Trigger-only functions must not be callable through the API roles.
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.audit_row_change() from public, anon, authenticated;
revoke execute on function public.enforce_note_link_ownership() from public, anon, authenticated;
revoke execute on function public.enforce_transaction_currency() from public, anon, authenticated;
revoke execute on function public.enforce_account_institution() from public, anon, authenticated;
revoke execute on function public.create_profile_for_new_user() from public, anon, authenticated;
revoke execute on function public.enforce_private_reference_ownership() from public, anon, authenticated;

-- Anonymous clients should never access private application tables directly.
revoke all on all tables in schema public from anon;
