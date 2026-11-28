-- VendorFlow database schema
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again: existing tables and data are left as they are.
-- Design notes:
--   * The app only talks to the database from server-side API routes using the
--     service-role key. RLS is enabled with NO policies, so the public anon key
--     cannot read or write anything.
--   * Full bank account numbers are never stored in plain text:
--     account_number_enc = AES-256-GCM ciphertext, account_last4 for display,
--     account_fingerprint = HMAC-SHA256 for duplicate detection.

create extension if not exists pgcrypto;

-- Human-friendly reference codes: VF-00001, VF-00002, ...
create sequence if not exists submission_ref_seq;

-- ---------------------------------------------------------------------------
-- submissions: one row per vendor submission
-- ---------------------------------------------------------------------------
create table if not exists submissions (
  id                    uuid primary key default gen_random_uuid(),
  reference_code        text not null unique
                        default ('VF-' || lpad(nextval('submission_ref_seq')::text, 5, '0')),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  scenario_key          text,               -- demo scenario used (null = typed manually)

  -- company
  legal_name            text,
  trade_name            text,
  entity_type           text check (entity_type in (
                          'private_limited','public_limited','llp','partnership',
                          'sole_proprietorship','huf','trust')),
  contact_name          text,               -- authorised signatory / proprietor
  email                 text,
  phone                 text,
  address_line          text,
  city                  text,
  state_code            text,               -- GST state code, e.g. '27' = Maharashtra
  pincode               text,

  -- tax
  pan                   text,
  gst_registered        boolean,
  gstin                 text,

  -- bank
  bank_account_holder   text,
  bank_name             text,
  ifsc                  text,
  account_number_enc    text,
  account_last4         text,
  account_fingerprint   text,
  account_confirm_match boolean,

  -- outcome (mirrors the latest run)
  status                text not null default 'submitted' check (status in (
                          'submitted','processing','approved','pending','rejected','error')),
  latest_run_id         uuid
);

create index if not exists submissions_pan_idx         on submissions (pan);
create index if not exists submissions_gstin_idx       on submissions (gstin);
create index if not exists submissions_fingerprint_idx on submissions (account_fingerprint);
create index if not exists submissions_email_idx       on submissions (lower(email));
create index if not exists submissions_phone_idx       on submissions (phone);
create index if not exists submissions_created_idx     on submissions (created_at desc);

-- ---------------------------------------------------------------------------
-- documents: one row per uploaded file (file itself lives in Supabase Storage)
-- ---------------------------------------------------------------------------
create table if not exists documents (
  id                uuid primary key default gen_random_uuid(),
  submission_id     uuid not null references submissions(id) on delete cascade,
  doc_type          text not null check (doc_type in (
                      'pan_card','gst_certificate','cancelled_cheque','msme_certificate')),
  storage_path      text not null,          -- path inside the private bucket
  original_filename text not null,
  declared_mime     text,                   -- what the browser said it was
  detected_type     text,                   -- from file signature bytes: pdf | png | jpeg | unknown
  size_bytes        int not null,
  uploaded_at       timestamptz not null default now()
);

create index if not exists documents_submission_idx on documents (submission_id);

-- ---------------------------------------------------------------------------
-- runs: one row per verification run of a submission
-- ---------------------------------------------------------------------------
create table if not exists runs (
  id                uuid primary key default gen_random_uuid(),
  submission_id     uuid not null references submissions(id) on delete cascade,
  run_number        int not null,           -- 1, 2, 3 ... per submission
  started_at        timestamptz not null default now(),
  finished_at       timestamptz,
  duration_ms       int,
  status            text not null default 'running'
                    check (status in ('running','completed','error')),
  error_message     text,
  rules_version     text not null,

  decision          text check (decision in ('approved','pending','rejected')),
  next_action       text,                   -- e.g. 'Awaiting vendor corrections'
  decision_summary  text,                   -- one-sentence explanation
  reasons           jsonb not null default '[]'::jsonb,   -- deciding rules [{ruleId, severity, message}]
  internal_notes    jsonb not null default '[]'::jsonb,   -- REVIEW / INFO items for procurement
  follow_up_subject text,
  follow_up_body    text,

  unique (submission_id, run_number)
);

create index if not exists runs_submission_idx on runs (submission_id, started_at desc);
create index if not exists runs_started_idx    on runs (started_at desc);

alter table submissions
  drop constraint if exists submissions_latest_run_fk;
alter table submissions
  add constraint submissions_latest_run_fk
  foreign key (latest_run_id) references runs(id) on delete set null;

-- ---------------------------------------------------------------------------
-- run_stages: one row per stage inside a run (this is the audit trail)
-- ---------------------------------------------------------------------------
create table if not exists run_stages (
  id           uuid primary key default gen_random_uuid(),
  run_id       uuid not null references runs(id) on delete cascade,
  stage_key    text not null,               -- 'intake', 'formats', 'consistency', ...
  stage_order  int not null,
  label        text not null,
  status       text not null check (status in ('passed','warning','failed','skipped','error')),
  started_at   timestamptz not null,
  finished_at  timestamptz not null,
  duration_ms  int not null,
  checks       jsonb not null default '[]'::jsonb,
  -- each check: {ruleId, label, severity: PASS|INFO|REVIEW|FIX|BLOCK|SKIPPED, message, field, fix}
  unique (run_id, stage_order)
);

create index if not exists run_stages_run_idx on run_stages (run_id, stage_order);

-- ---------------------------------------------------------------------------
-- Security: RLS on, no policies → only the server (service role) has access
-- ---------------------------------------------------------------------------
alter table submissions enable row level security;
alter table documents   enable row level security;
alter table runs        enable row level security;
alter table run_stages  enable row level security;

-- Table permissions, stated explicitly (newer Supabase projects may not grant
-- them automatically): only the server role may use these tables.
revoke all on table submissions, documents, runs, run_stages from anon, authenticated;
grant select, insert, update, delete
  on table submissions, documents, runs, run_stages to service_role;
grant usage, select on sequence submission_ref_seq to service_role;

-- Private storage bucket for vendor documents (files only reachable via signed URLs)
insert into storage.buckets (id, name, public)
values ('vendor-documents', 'vendor-documents', false)
on conflict (id) do nothing;
