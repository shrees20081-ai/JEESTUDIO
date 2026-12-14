-- JEESTUDIO Supabase PostgreSQL Schema & Row-Level Security Policies
-- Run this SQL once in your Supabase Dashboard -> SQL Editor.

create table if not exists public.students (
  uid text primary key,
  display_name text not null,
  email text not null unique,
  mobile_number text,
  student_class text check (student_class in ('11th', '12th', '12th +')),
  city text,
  auth_provider text not null default 'password' check (auth_provider in ('google', 'password', 'google+password')),
  password_configured boolean not null default false,
  profile_completed boolean not null default false,
  photo_url text,
  created_at timestamptz not null default now(),
  last_login_at timestamptz not null default now()
);

create index if not exists idx_students_email_lower on public.students (lower(email));

create table if not exists public.student_downloads (
  download_id text primary key,
  user_id text not null references public.students(uid) on delete cascade,
  material_id text not null,
  material_title text not null,
  material_type text not null,
  subject text not null,
  exam_track text not null,
  downloaded_at timestamptz not null default now()
);

create index if not exists idx_student_downloads_user_time
  on public.student_downloads (user_id, downloaded_at desc);

create table if not exists public.student_bookmarks (
  bookmark_id text primary key,
  user_id text not null references public.students(uid) on delete cascade,
  material_id text not null,
  material_title text not null,
  material_type text not null,
  subject text not null,
  exam_track text not null,
  saved_at timestamptz not null default now()
);

create index if not exists idx_student_bookmarks_user_time
  on public.student_bookmarks (user_id, saved_at desc);

create table if not exists public.material_requests (
  request_id text primary key,
  user_id text,
  student_name text not null,
  email text not null,
  material_title text not null,
  subject text not null,
  exam_track text not null,
  notes text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.materials (
  material_id text primary key,
  slug text not null,
  title text not null,
  tag text not null default 'JEE',
  material_type text not null default 'Notes',
  subject text not null default 'Physics',
  exam_track text not null default 'Both',
  description text not null,
  highlights jsonb not null default '[]'::jsonb,
  chapter_rows jsonb not null default '[]'::jsonb,
  seo_title text,
  seo_description text,
  date_uploaded text not null,
  external_url text,
  has_attached_pdf boolean not null default false,
  pdf_file_size_bytes integer not null default 0,
  page_count integer not null default 24,
  file_size_label text not null default 'PDF',
  filename text not null,
  created_at_ms bigint not null,
  updated_at_ms bigint not null
);

create index if not exists idx_materials_created_at_ms on public.materials (created_at_ms desc);

create table if not exists public.deleted_materials (
  material_id text primary key,
  deleted_at timestamptz not null default now()
);

create table if not exists public.material_files (
  material_id text primary key references public.materials(material_id) on delete cascade,
  filename text not null,
  base64_data text not null,
  size_bytes integer not null default 0,
  updated_at timestamptz not null default now()
);

-- Enable Row-Level Security (RLS)
alter table public.students enable row level security;
alter table public.student_downloads enable row level security;
alter table public.student_bookmarks enable row level security;
alter table public.material_requests enable row level security;
alter table public.materials enable row level security;
alter table public.deleted_materials enable row level security;
alter table public.material_files enable row level security;

-- Public Catalog Policies
drop policy if exists "Public can read materials" on public.materials;
create policy "Public can read materials"
  on public.materials for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read deleted materials" on public.deleted_materials;
create policy "Public can read deleted materials"
  on public.deleted_materials for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read attached material files" on public.material_files;
create policy "Public can read attached material files"
  on public.material_files for select
  to anon, authenticated
  using (true);

-- Student Own-Row Policies
drop policy if exists "Students read own profile" on public.students;
create policy "Students read own profile"
  on public.students for select
  to authenticated
  using (auth.uid()::text = uid);

drop policy if exists "Students insert own profile" on public.students;
create policy "Students insert own profile"
  on public.students for insert
  to authenticated
  with check (auth.uid()::text = uid);

drop policy if exists "Students update own profile" on public.students;
create policy "Students update own profile"
  on public.students for update
  to authenticated
  using (auth.uid()::text = uid)
  with check (auth.uid()::text = uid);

drop policy if exists "Students read own downloads" on public.student_downloads;
create policy "Students read own downloads"
  on public.student_downloads for select
  to authenticated
  using (auth.uid()::text = user_id);

drop policy if exists "Students insert own downloads" on public.student_downloads;
create policy "Students insert own downloads"
  on public.student_downloads for insert
  to authenticated
  with check (auth.uid()::text = user_id);

drop policy if exists "Students delete own downloads" on public.student_downloads;
create policy "Students delete own downloads"
  on public.student_downloads for delete
  to authenticated
  using (auth.uid()::text = user_id);

drop policy if exists "Students read own bookmarks" on public.student_bookmarks;
create policy "Students read own bookmarks"
  on public.student_bookmarks for select
  to authenticated
  using (auth.uid()::text = user_id);

drop policy if exists "Students insert own bookmarks" on public.student_bookmarks;
create policy "Students insert own bookmarks"
  on public.student_bookmarks for insert
  to authenticated
  with check (auth.uid()::text = user_id);

drop policy if exists "Students delete own bookmarks" on public.student_bookmarks;
create policy "Students delete own bookmarks"
  on public.student_bookmarks for delete
  to authenticated
  using (auth.uid()::text = user_id);

-- Material Requests Policies
drop policy if exists "Anyone can insert material requests" on public.material_requests;
create policy "Anyone can insert material requests"
  on public.material_requests for insert
  to anon, authenticated
  with check (user_id is null or auth.uid()::text = user_id);

drop policy if exists "Students read own material requests" on public.material_requests;
create policy "Students read own material requests"
  on public.material_requests for select
  to authenticated
  using (auth.uid()::text = user_id);
