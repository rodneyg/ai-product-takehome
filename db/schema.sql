create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  display_name text not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_idx on sessions(user_id);

create table if not exists questions (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references users(id) on delete set null,
  title text not null,
  details text not null default '',
  category text not null,
  closes_at timestamptz not null,
  outcome boolean,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists questions_closes_idx on questions(closes_at);

create table if not exists calls (
  question_id uuid not null references questions(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  probability int not null check (probability between 1 and 99),
  reasoning text not null default '',
  updated_at timestamptz not null default now(),
  primary key (question_id, user_id)
);
create index if not exists calls_user_idx on calls(user_id);
