-- Daily to-do / schedule module with reminders

create type public.scheduled_task_status as enum (
  'pending',
  'completed',
  'cancelled'
);

create table public.scheduled_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  assignee_id uuid not null references public.profiles (id) on delete cascade,
  created_by_id uuid not null references public.profiles (id) on delete restrict,
  title text not null,
  description text,
  scheduled_at timestamptz not null,
  timezone text not null default 'America/New_York',
  duration_minutes int not null default 30 check (duration_minutes > 0),
  status public.scheduled_task_status not null default 'pending',
  remind_minutes_before int not null default 15 check (remind_minutes_before >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index scheduled_tasks_assignee_scheduled_idx
  on public.scheduled_tasks (assignee_id, scheduled_at);

create index scheduled_tasks_org_scheduled_idx
  on public.scheduled_tasks (organization_id, scheduled_at);

create trigger scheduled_tasks_updated_at
  before update on public.scheduled_tasks
  for each row
  execute function public.set_updated_at();

alter table public.scheduled_tasks enable row level security;

-- Assignee or creator can read their tasks; managers/admins read org tasks
create policy "scheduled_tasks_select_scoped"
  on public.scheduled_tasks
  for select
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (
      assignee_id = auth.uid()
      or created_by_id = auth.uid()
      or public.is_manager_or_above()
    )
  );

create policy "scheduled_tasks_insert_scoped"
  on public.scheduled_tasks
  for insert
  to authenticated
  with check (
    organization_id = public.current_user_org_id()
    and (
      (assignee_id = auth.uid() and created_by_id = auth.uid())
      or public.is_manager_or_above()
    )
  );

create policy "scheduled_tasks_update_scoped"
  on public.scheduled_tasks
  for update
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (
      assignee_id = auth.uid()
      or created_by_id = auth.uid()
      or public.is_manager_or_above()
    )
  )
  with check (
    organization_id = public.current_user_org_id()
  );

create policy "scheduled_tasks_delete_scoped"
  on public.scheduled_tasks
  for delete
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (
      assignee_id = auth.uid()
      or created_by_id = auth.uid()
      or public.is_manager_or_above()
    )
  );
