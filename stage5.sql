create table if not exists public.homework (
  id uuid primary key default gen_random_uuid(), title text not null, details text default '',
  grade text not null, due text default '', created_at timestamptz default now());
create table if not exists public.homework_answers (
  homework_id uuid references public.homework on delete cascade,
  student_id uuid references public.profiles on delete cascade,
  answer text default '', images jsonb default '[]'::jsonb, score text default '', note text default '',
  submitted_at timestamptz default now(), primary key (homework_id, student_id));
alter table public.homework enable row level security;
alter table public.homework_answers enable row level security;
grant all on table public.homework, public.homework_answers to service_role;
