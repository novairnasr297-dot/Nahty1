-- Queen of Math (Mrs Eman Adel) — Supabase PostgreSQL Schema
-- لرفع المنصة أونلاين: شغّلي هذا الكود داخل SQL Editor في مشروع Supabase جديد

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null,
  phone text default '',
  parent_phone text default '',
  role text not null default 'student' check (role in ('student', 'teacher')),
  grade text not null default 'الصف الأول الثانوي',
  student_group text default 'مجموعة عامة',
  student_code text unique,
  active boolean default true,
  created_at timestamptz default now()
);

create table if not exists public.exams (
  id text primary key,
  title text not null,
  description text default '',
  grade text not null,
  unit text default '',
  type text not null default 'online' check (type in ('online', 'offline')),
  duration_minutes int default 30,
  total_marks numeric default 10,
  passing_marks numeric default 5,
  status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  shuffle_questions boolean default false,
  allow_review boolean default true,
  questions jsonb default '[]'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.submissions (
  id text primary key,
  exam_id text not null references public.exams(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz default now(),
  submitted_at timestamptz,
  graded_at timestamptz,
  status text not null default 'in_progress' check (status in ('in_progress', 'pending_review', 'graded')),
  answers jsonb default '{}'::jsonb,
  question_scores jsonb default '{}'::jsonb,
  auto_score numeric default 0,
  manual_bonus numeric default 0,
  total_score numeric default 0,
  max_score numeric default 0,
  percentage numeric default 0,
  passed boolean default false,
  teacher_feedback text default '',
  is_offline boolean default false,
  time_spent_seconds int default 0
);

create table if not exists public.announcements (
  id text primary key,
  title text not null,
  body text not null,
  grade text default 'الكل',
  pinned boolean default false,
  created_at timestamptz default now()
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.exams enable row level security;
alter table public.submissions enable row level security;
alter table public.announcements enable row level security;

-- Helper: Check if logged in user is teacher
create or replace function public.is_teacher()
returns boolean language sql security definer as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'teacher'
  );
$$;

-- لا توجد Policies: المتصفح لا يصل للجداول، السيرفر فقط (service_role).

-- بعد إضافة المدرّسة من Authentication، شغّلي (بإيميلها):
-- insert into public.profiles (id, name, email, role)
-- select id, 'ميس إيمان عادل', email, 'teacher' from auth.users where email = 'TEACHER@EMAIL.COM';
