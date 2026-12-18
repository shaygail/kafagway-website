-- Same statements as SCHEMA in src/lib/db.ts. The app applies that copy so hosting does not read this file.
create table if not exists website_content (
  id integer primary key,
  document jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists website_media (
  key text primary key,
  content_type text not null,
  bytes bytea not null,
  updated_at timestamptz not null default now()
);

create table if not exists website_sessions (
  token_hash text primary key,
  expires_at timestamptz not null
);

create table if not exists website_login_attempts (
  id bigserial primary key,
  ip text,
  at timestamptz not null default now()
);

create index if not exists website_login_attempts_at_idx on website_login_attempts (at);

create table if not exists website_media_uploads (
  id text primary key,
  key text not null,
  byte_size integer not null,
  created_at timestamptz not null default now()
);

create table if not exists website_media_chunks (
  upload_id text not null,
  idx integer not null,
  bytes bytea not null,
  primary key (upload_id, idx)
);

alter table website_content enable row level security;
alter table website_media enable row level security;
alter table website_sessions enable row level security;
alter table website_login_attempts enable row level security;
alter table website_media_uploads enable row level security;
alter table website_media_chunks enable row level security;
