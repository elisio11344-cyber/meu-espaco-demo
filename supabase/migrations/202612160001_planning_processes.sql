create table public.planning_processes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  planning_id uuid not null references public.plannings(id) on delete cascade,
  parent_id uuid references public.planning_processes(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 100),
  description text not null default '' check (char_length(description) <= 500),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed', 'blocked')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger planning_processes_updated_at before update on public.planning_processes
for each row execute function public.set_updated_at();

alter table public.planning_processes enable row level security;

create policy "users_manage_own_planning_processes"
on public.planning_processes for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create index planning_processes_user_planning_idx
on public.planning_processes(user_id, planning_id, parent_id, sort_order);
