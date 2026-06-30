-- Operational work tasks: bulk assign, optional proof files, cancel with reason.

create type public.work_task_assignment_status as enum (
  'pending',
  'in_progress',
  'completed',
  'cancelled'
);

create table public.work_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  created_by_id uuid not null references public.profiles (id) on delete restrict,
  title text not null,
  description text,
  proof_required boolean not null default false,
  due_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.work_task_assignments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  work_task_id uuid not null references public.work_tasks (id) on delete cascade,
  assignee_id uuid not null references public.profiles (id) on delete cascade,
  assigned_by_id uuid not null references public.profiles (id) on delete restrict,
  status public.work_task_assignment_status not null default 'pending',
  completion_note text,
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancelled_by_id uuid references public.profiles (id) on delete set null,
  cancellation_reason text,
  assigned_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (work_task_id, assignee_id)
);

create table public.work_task_attachments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  assignment_id uuid not null references public.work_task_assignments (id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  file_size_bytes bigint not null default 0,
  uploaded_by_id uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now()
);

create index work_tasks_org_created_idx
  on public.work_tasks (organization_id, created_at desc);

create index work_task_assignments_assignee_status_idx
  on public.work_task_assignments (assignee_id, status, assigned_at desc);

create index work_task_assignments_task_idx
  on public.work_task_assignments (work_task_id);

create index work_task_assignments_org_status_idx
  on public.work_task_assignments (organization_id, status);

create trigger work_tasks_updated_at
  before update on public.work_tasks
  for each row
  execute function public.set_updated_at();

create trigger work_task_assignments_updated_at
  before update on public.work_task_assignments
  for each row
  execute function public.set_updated_at();

alter table public.work_tasks enable row level security;
alter table public.work_task_assignments enable row level security;
alter table public.work_task_attachments enable row level security;

-- Tasks: assignees, creators, and managers/admins in org
create policy "work_tasks_select_scoped"
  on public.work_tasks
  for select
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (
      public.is_manager_or_above()
      or created_by_id = auth.uid()
      or exists (
        select 1
        from public.work_task_assignments wta
        where wta.work_task_id = work_tasks.id
          and wta.assignee_id = auth.uid()
      )
    )
  );

create policy "work_tasks_insert_manager"
  on public.work_tasks
  for insert
  to authenticated
  with check (
    organization_id = public.current_user_org_id()
    and public.is_manager_or_above()
    and created_by_id = auth.uid()
  );

create policy "work_tasks_update_creator"
  on public.work_tasks
  for update
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (created_by_id = auth.uid() or public.is_manager_or_above())
  )
  with check (organization_id = public.current_user_org_id());

-- Assignments
create policy "work_task_assignments_select_scoped"
  on public.work_task_assignments
  for select
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (
      assignee_id = auth.uid()
      or assigned_by_id = auth.uid()
      or public.is_manager_or_above()
    )
  );

create policy "work_task_assignments_insert_manager"
  on public.work_task_assignments
  for insert
  to authenticated
  with check (
    organization_id = public.current_user_org_id()
    and public.is_manager_or_above()
  );

create policy "work_task_assignments_update_scoped"
  on public.work_task_assignments
  for update
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (
      assignee_id = auth.uid()
      or assigned_by_id = auth.uid()
      or public.is_manager_or_above()
    )
  )
  with check (organization_id = public.current_user_org_id());

-- Attachments
create policy "work_task_attachments_select_scoped"
  on public.work_task_attachments
  for select
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and exists (
      select 1
      from public.work_task_assignments wta
      where wta.id = work_task_attachments.assignment_id
        and (
          wta.assignee_id = auth.uid()
          or wta.assigned_by_id = auth.uid()
          or public.is_manager_or_above()
        )
    )
  );

create policy "work_task_attachments_insert_assignee"
  on public.work_task_attachments
  for insert
  to authenticated
  with check (
    organization_id = public.current_user_org_id()
    and exists (
      select 1
      from public.work_task_assignments wta
      where wta.id = work_task_attachments.assignment_id
        and wta.assignee_id = auth.uid()
        and wta.status in ('pending', 'in_progress')
    )
    and uploaded_by_id = auth.uid()
  );

-- Private bucket for proof uploads
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'work-task-proofs',
  'work-task-proofs',
  false,
  26214400,
  array[
    'image/png',
    'image/jpeg',
    'image/gif',
    'image/webp',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/zip',
    'application/x-zip-compressed',
    'application/vnd.rar',
    'application/x-rar-compressed',
    'application/octet-stream'
  ]
)
on conflict (id) do nothing;

create policy "work_task_proofs_select_org_member"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'work-task-proofs'
    and (storage.foldername(name))[1] = public.current_user_org_id()::text
  );

create policy "work_task_proofs_insert_org_member"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'work-task-proofs'
    and (storage.foldername(name))[1] = public.current_user_org_id()::text
  );
