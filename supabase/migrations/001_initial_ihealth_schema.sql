-- =============================================================================
-- !HEALTH (IHEALTH) — PRODUCTION SUPABASE / POSTGRESQL SCHEMA
-- =============================================================================
-- Includes:
--   1. Extensions & strict enum types
--   2. Full Supabase Auth (auth.users) integration, triggers & role protection
--   3. Core clinical, CHW, pharmacy, lab chain-of-custody, radiology & billing tables
--   4. Offline-first idempotent sync ledger & SHA-256 batch audit logs
--   5. DHIS2 interoperability metadata mapping & Tracker/dataValueSets job tracking
--   6. Immutable security & clinical audit trail
--   7. Strict Row-Level Security (RLS) policies on every table
--   8. Performance indexes, Realtime publication & Storage bucket policies
--
-- How to run:
--   Paste into Supabase Dashboard -> SQL Editor -> New Query -> Run.
--   After running, promote your initial admin account once:
--     UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin@domain.com';
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1. EXTENSIONS
-- -----------------------------------------------------------------------------
create extension if not exists pgcrypto;
create extension if not exists citext;

-- -----------------------------------------------------------------------------
-- 2. ENUM TYPES
-- -----------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum (
    'patient', 'chw', 'doctor', 'pharmacist', 'lab', 'government', 'researcher', 'admin'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.triage_risk as enum ('LOW', 'MODERATE', 'HIGH');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.chw_priority as enum ('routine', 'follow-up', 'urgent', 'referral');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.chw_status as enum ('pending', 'completed', 'synced');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.stock_status as enum ('in-stock', 'low-stock', 'out-of-stock');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.specimen_stage as enum ('collection', 'transit', 'reception', 'analysis', 'verified');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('complete', 'settled', 'escrow_cleared', 'pending');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.sync_operation as enum ('upsert', 'delete');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.dhis2_mode as enum ('live', 'preview');
exception when duplicate_object then null; end $$;

-- -----------------------------------------------------------------------------
-- 3. UTILITY FUNCTIONS & IMMUTABILITY GUARDS
-- -----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.prevent_mutation_on_append_only()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Table %.% is append-only; % is not permitted.', tg_table_schema, tg_table_name, tg_op;
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. AUTHENTICATION PROFILES & SECURITY TABLES
-- -----------------------------------------------------------------------------
create table if not exists public.facilities (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  facility_type text not null,
  country_code char(2) not null default 'KE',
  region text,
  latitude double precision,
  longitude double precision,
  dhis2_org_unit_id text,
  dhis2_org_unit_code text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email citext unique not null,
  full_name text not null,
  role public.user_role not null default 'patient',
  country_code char(2) not null default 'KE',
  country_name text not null default 'Kenya',
  facility_id uuid references public.facilities(id) on delete set null,
  health_facility text,
  national_health_id_or_license text unique,
  avatar_url text,
  bio text,
  email_verified boolean not null default false,
  settings jsonb not null default '{
    "offlineFirstMode": true,
    "lowBandwidthOptimization": false,
    "biometricGateRequired": false,
    "soundAlertsEnabled": true,
    "highContrastMode": false,
    "autoSyncWhenOnline": true,
    "telemedicinePushNotifications": true,
    "defaultLanguage": "en"
  }'::jsonb,
  gamification jsonb not null default '{
    "level": 1,
    "levelTitle": "Clinical Member",
    "currentXp": 0,
    "nextLevelXp": 500,
    "dailyStreak": 0,
    "screeningsCompleted": 0,
    "triageReviewsCount": 0,
    "syncsPushed": 0,
    "badges": []
  }'::jsonb,
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe role helper functions (must follow profiles table creation)
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public, auth
as $$
  select role from public.profiles where id = auth.uid() and is_active = true;
$$;

create or replace function public.has_role(variadic allowed_roles public.user_role[])
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and is_active = true
      and role = any(allowed_roles)
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.has_role('admin');
$$;

-- Prevent non-admin authenticated users from changing privileged profile columns
create or replace function public.protect_profile_privileged_fields()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  -- Allow service_role (SQL Editor / backend server), admins, or the auth.users sync trigger
  if coalesce(auth.role(), '') = 'service_role'
     or (pg_trigger_depth() > 1 and current_setting('app.trusted_auth_sync', true) = 'on')
     or public.is_admin() then
    return new;
  end if;

  if new.role is distinct from old.role then
    raise exception 'Users cannot change their own role.';
  end if;
  if new.email_verified is distinct from old.email_verified then
    raise exception 'email_verified is managed by authentication.';
  end if;
  if new.is_active is distinct from old.is_active then
    raise exception 'Users cannot change account active state.';
  end if;
  if new.email is distinct from old.email then
    raise exception 'Update email through Supabase Auth.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_fields on public.profiles;
create trigger trg_protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_privileged_fields();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Automatically provision public.profiles on Supabase Auth signup.
-- Always defaults role to 'patient' to block client-side privilege escalation.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  insert into public.profiles (
    id,
    email,
    full_name,
    role,
    country_code,
    country_name,
    email_verified
  )
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    'patient',
    upper(coalesce(nullif(trim(new.raw_user_meta_data ->> 'country_code'), ''), 'KE')),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'country_name'), ''), 'Kenya'),
    (new.email_confirmed_at is not null)
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Keep email_verified & last_login_at mirrored from auth.users
create or replace function public.sync_auth_user_metadata()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  perform set_config('app.trusted_auth_sync', 'on', true);
  update public.profiles
  set
    email = coalesce(new.email, email),
    email_verified = (new.email_confirmed_at is not null),
    last_login_at = coalesce(new.last_sign_in_at, last_login_at),
    updated_at = now()
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
  after update of email, email_confirmed_at, last_sign_in_at on auth.users
  for each row execute function public.sync_auth_user_metadata();

-- Private per-user notes
create table if not exists public.user_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  category text not null check (category in ('clinical', 'field', 'research', 'personal')),
  content text not null,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- WebAuthn / FIDO2 passkey storage (verified strictly server-side)
create table if not exists public.webauthn_credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  credential_id text unique not null,
  public_key text not null,
  sign_count bigint not null default 0,
  transports text[] not null default '{}',
  device_name text,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

create table if not exists public.webauthn_challenges (
  challenge text primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  purpose text not null check (purpose in ('register', 'authenticate')),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 5. CORE CLINICAL & OPERATIONAL TABLES
-- -----------------------------------------------------------------------------
create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles(id) on delete set null,
  national_health_id text unique not null,
  full_name text not null,
  age integer check (age >= 0 and age <= 130),
  sex text check (sex in ('Female', 'Male', 'Other')),
  blood_type text,
  location text,
  country_code char(2) not null default 'KE',
  phone text,
  latitude double precision,
  longitude double precision,
  vitals jsonb not null default '{}'::jsonb,
  conditions text[] not null default '{}',
  allergies text[] not null default '{}',
  immunizations text[] not null default '{}',
  emergency_contact jsonb not null default '{}'::jsonb,
  data_consent jsonb not null default '{
    "clinicalCare": true,
    "research": false,
    "aiImprovement": false,
    "publicHealth": false
  }'::jsonb,
  ai_summary jsonb,
  dhis2_tracked_entity_id text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.patient_medications (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  prescribed_by uuid references public.profiles(id) on delete set null,
  name text not null,
  dosage text not null,
  frequency text not null,
  adherence integer check (adherence between 0 and 100) default 100,
  remaining_days integer default 30,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid references public.profiles(id) on delete set null,
  facility_id uuid references public.facilities(id) on delete set null,
  title text not null,
  appointment_type text not null check (appointment_type in ('in-person', 'telemedicine')),
  scheduled_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled', 'no-show')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.clinical_timeline_events (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  facility_id uuid references public.facilities(id) on delete set null,
  event_type text not null check (event_type in ('consultation', 'lab', 'medication', 'vitals', 'imaging', 'referral')),
  title text not null,
  summary text not null,
  evidence_id text,
  status text not null default 'verified' check (status in ('verified', 'pending', 'draft')),
  occurred_at timestamptz not null default now(),
  sha256_hash text,
  created_at timestamptz not null default now()
);

create table if not exists public.triage_assessments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references public.patients(id) on delete cascade,
  submitted_by uuid references public.profiles(id) on delete set null,
  symptoms text not null,
  duration text,
  severity integer not null check (severity between 1 and 10),
  risk public.triage_risk not null,
  headline text not null,
  clinical_rationale text not null,
  recommended_action text not null,
  action_type text not null check (action_type in ('SELF_CARE', 'CLINIC', 'EMERGENCY')),
  source text not null default 'gemini',
  vitals jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.chw_visits (
  id uuid primary key default gen_random_uuid(),
  chw_id uuid not null references public.profiles(id) on delete restrict,
  patient_id uuid references public.patients(id) on delete set null,
  facility_id uuid references public.facilities(id) on delete set null,
  household_id text not null,
  head_of_household text not null,
  members_count integer not null check (members_count > 0),
  location text not null,
  latitude double precision,
  longitude double precision,
  accuracy_meters double precision,
  distance_km numeric(6,2) default 0,
  priority public.chw_priority not null default 'routine',
  status public.chw_status not null default 'pending',
  risk_category text not null default 'stable'
    check (risk_category in ('stable', 'needs-followup', 'high-risk', 'referral-required', 'emergency')),
  screening_notes text,
  dhis2_event_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.imaging_scans (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  uploaded_by uuid references public.profiles(id) on delete set null,
  modality text not null check (modality in ('X-ray', 'CT', 'Ultrasound', 'Mammography')),
  body_part text not null,
  storage_path text not null, -- private Supabase Storage object path
  findings jsonb not null default '[]'::jsonb,
  overall_confidence numeric(5,2),
  specialist_review_required boolean not null default false,
  notes text,
  scanned_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.pharmacy_inventory (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid references public.facilities(id) on delete set null,
  name text not null,
  category text not null,
  stock_status public.stock_status not null default 'in-stock',
  quantity integer not null default 0 check (quantity >= 0),
  reorder_threshold integer not null default 20,
  unit_price numeric(12,2) not null default 0,
  currency char(3) not null default 'KES',
  prescription_required boolean not null default false,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.medication_batches (
  id uuid primary key default gen_random_uuid(),
  inventory_id uuid references public.pharmacy_inventory(id) on delete set null,
  facility_id uuid references public.facilities(id) on delete set null,
  batch_number text not null,
  medicine_name text not null,
  category text not null,
  dosage_form text,
  stock_units integer not null default 0 check (stock_units >= 0),
  unit_cost numeric(12,2) default 0,
  currency char(3) not null default 'KES',
  manufacture_date date,
  expiry_date date not null,
  storage_condition text not null default 'Room Temp (<25°C)',
  burn_rate_per_day numeric(10,2) default 0,
  is_redistributed boolean not null default false,
  transfer_manifest_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lab_specimens (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  ordered_by uuid references public.profiles(id) on delete set null,
  facility_id uuid references public.facilities(id) on delete set null,
  test_type text not null,
  specimen_type text not null check (specimen_type in ('Blood', 'Sputum', 'Urine', 'Stool', 'Swab', 'Biopsy', 'CSF')),
  priority text not null default 'routine' check (priority in ('stat', 'urgent', 'routine')),
  current_stage public.specimen_stage not null default 'collection',
  tamper_seal_id text not null,
  current_temperature_c numeric(5,2),
  temp_required_range text,
  cold_chain_compliant boolean not null default true,
  current_custodian_id uuid references public.profiles(id) on delete set null,
  current_location text,
  result text,
  flag text check (flag in ('normal', 'abnormal', 'critical')),
  collected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.specimen_custody_logs (
  id uuid primary key default gen_random_uuid(),
  specimen_id uuid not null references public.lab_specimens(id) on delete cascade,
  custodian_id uuid references public.profiles(id) on delete set null,
  stage public.specimen_stage not null,
  facility_name text not null,
  temperature_c numeric(5,2),
  temperature_status text not null check (temperature_status in ('optimal', 'warning', 'breached')),
  tamper_seal_status text not null check (tamper_seal_status in ('intact', 'broken', 'inspected')),
  notes text,
  signature_hash text not null,
  recorded_at timestamptz not null default now()
);

create table if not exists public.epidemic_clusters (
  id uuid primary key default gen_random_uuid(),
  disease text not null,
  region text not null,
  country_code char(2) not null,
  latitude double precision not null,
  longitude double precision not null,
  case_count integer not null default 0 check (case_count >= 0),
  percentage_change numeric(6,2) default 0,
  trend text not null check (trend in ('increasing', 'stable', 'decreasing')),
  alert_level text not null check (alert_level in ('normal', 'monitoring', 'emerging', 'active-outbreak')),
  signals text[] not null default '{}',
  confidence text not null check (confidence in ('High', 'Moderate', 'Emerging')),
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_settlements (
  id uuid primary key default gen_random_uuid(),
  settlement_number text unique not null,
  payer_id uuid not null references public.profiles(id) on delete restrict,
  beneficiary_id uuid references public.profiles(id) on delete set null,
  appointment_id uuid references public.appointments(id) on delete set null,
  category text not null check (category in ('doctor_consultation', 'self_medication')),
  title text not null,
  amount numeric(14,2) not null check (amount >= 0),
  currency char(3) not null default 'KES',
  fee_breakdown jsonb not null default '{}'::jsonb,
  payment_method text not null check (
    payment_method in ('mpesa', 'mtn_momo', 'airtel_money', 'orange_money', 'card', 'sovereign_wallet')
  ),
  payment_reference text,
  status public.payment_status not null default 'pending',
  transaction_hash text not null,
  qr_code_token text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.clinical_exchange_events (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_role public.user_role not null,
  target_role text not null, -- role name or 'all'
  patient_id uuid references public.patients(id) on delete set null,
  category text not null,
  title text not null,
  content text not null,
  priority text not null default 'routine' check (priority in ('routine', 'urgent', 'critical')),
  acknowledged_by uuid references public.profiles(id) on delete set null,
  acknowledged_at timestamptz,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 6. OFFLINE SYNC LEDGER, DHIS2 INTEROPERABILITY & IMMUTABLE AUDIT LOGS
-- -----------------------------------------------------------------------------
create table if not exists public.sync_mutations (
  server_revision bigserial primary key,
  mutation_id text unique not null,
  entity_type text not null,
  entity_id text not null,
  operation public.sync_operation not null default 'upsert',
  payload jsonb not null default '{}'::jsonb,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role public.user_role,
  client_updated_at timestamptz not null,
  server_received_at timestamptz not null default now()
);

create table if not exists public.sync_audit_logs (
  id uuid primary key default gen_random_uuid(),
  batch_id text unique not null,
  actor_id uuid references public.profiles(id) on delete set null,
  record_count integer not null default 0,
  file_size_bytes bigint not null default 0,
  sha256_hash text not null,
  hash_status text not null check (hash_status in ('VERIFIED', 'CONFIRMED_ON_CHAIN', 'PENDING_ANCHOR')),
  destination_node text not null,
  transmission_protocol text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.dhis2_metadata_map (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('facility', 'data_element', 'data_set', 'program')),
  local_id text not null,
  dhis2_uid text not null,
  dhis2_code text,
  display_name text not null,
  updated_at timestamptz not null default now(),
  unique (entity_type, local_id)
);

create table if not exists public.dhis2_sync_jobs (
  id uuid primary key default gen_random_uuid(),
  job_uid text unique not null,
  job_type text not null check (job_type in ('dataValueSets', 'tracker')),
  mode public.dhis2_mode not null default 'preview',
  status text not null default 'QUEUED',
  record_count integer not null default 0,
  stats jsonb not null default '{}'::jsonb,
  validation_report jsonb not null default '{}'::jsonb,
  sha256_hash text,
  submitted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.security_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role public.user_role,
  action text not null,
  resource_type text not null,
  resource_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Enforce append-only immutability on audit & custody tables
drop trigger if exists trg_immutable_specimen_custody on public.specimen_custody_logs;
create trigger trg_immutable_specimen_custody
  before update or delete on public.specimen_custody_logs
  for each row execute function public.prevent_mutation_on_append_only();

drop trigger if exists trg_immutable_sync_audit on public.sync_audit_logs;
create trigger trg_immutable_sync_audit
  before update or delete on public.sync_audit_logs
  for each row execute function public.prevent_mutation_on_append_only();

drop trigger if exists trg_immutable_security_audit on public.security_audit_logs;
create trigger trg_immutable_security_audit
  before update or delete on public.security_audit_logs
  for each row execute function public.prevent_mutation_on_append_only();

-- Standard updated_at triggers
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'facilities', 'user_notes', 'patients', 'patient_medications',
    'appointments', 'chw_visits', 'pharmacy_inventory',
    'medication_batches', 'lab_specimens', 'epidemic_clusters',
    'dhis2_metadata_map', 'dhis2_sync_jobs'
  ] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I;', tbl, tbl);
    execute format('create trigger trg_%I_updated_at before update on public.%I for each row execute function public.handle_updated_at();', tbl, tbl);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- 7. ROW-LEVEL SECURITY (RLS) POLICIES
-- -----------------------------------------------------------------------------
alter table public.facilities enable row level security;
alter table public.profiles enable row level security;
alter table public.user_notes enable row level security;
alter table public.webauthn_credentials enable row level security;
alter table public.webauthn_challenges enable row level security;
alter table public.patients enable row level security;
alter table public.patient_medications enable row level security;
alter table public.appointments enable row level security;
alter table public.clinical_timeline_events enable row level security;
alter table public.triage_assessments enable row level security;
alter table public.chw_visits enable row level security;
alter table public.imaging_scans enable row level security;
alter table public.pharmacy_inventory enable row level security;
alter table public.medication_batches enable row level security;
alter table public.lab_specimens enable row level security;
alter table public.specimen_custody_logs enable row level security;
alter table public.epidemic_clusters enable row level security;
alter table public.payment_settlements enable row level security;
alter table public.clinical_exchange_events enable row level security;
alter table public.sync_mutations enable row level security;
alter table public.sync_audit_logs enable row level security;
alter table public.dhis2_metadata_map enable row level security;
alter table public.dhis2_sync_jobs enable row level security;
alter table public.security_audit_logs enable row level security;

-- Facilities: authenticated users can read active facilities; admins manage
create policy facilities_read on public.facilities
  for select to authenticated using (true);
create policy facilities_admin_write on public.facilities
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Profiles: users read/update self (privileged columns guarded by trigger); admins manage all;
-- clinicians can read basic directory info
create policy profiles_select on public.profiles
  for select to authenticated using (
    id = auth.uid() or public.has_role('doctor', 'chw', 'pharmacist', 'lab', 'government', 'admin')
  );
create policy profiles_update_self on public.profiles
  for update to authenticated using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- Private notes: strictly owner-only
create policy user_notes_owner_all on public.user_notes
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- WebAuthn credentials: owner read/delete; writes handled by server service_role
create policy webauthn_creds_read_own on public.webauthn_credentials
  for select to authenticated using (user_id = auth.uid());
create policy webauthn_creds_delete_own on public.webauthn_credentials
  for delete to authenticated using (user_id = auth.uid());
-- webauthn_challenges has no client policies -> accessible solely via service_role

-- Patients: patient sees own; clinical roles see & manage care records
create policy patients_read on public.patients
  for select to authenticated using (
    user_id = auth.uid()
    or created_by = auth.uid()
    or public.has_role('doctor', 'chw', 'lab', 'pharmacist', 'admin')
  );
create policy patients_insert on public.patients
  for insert to authenticated with check (
    user_id = auth.uid() or public.has_role('doctor', 'chw', 'admin')
  );
create policy patients_update on public.patients
  for update to authenticated using (
    user_id = auth.uid() or public.has_role('doctor', 'chw', 'admin')
  ) with check (
    user_id = auth.uid() or public.has_role('doctor', 'chw', 'admin')
  );
create policy patients_delete_admin on public.patients
  for delete to authenticated using (public.is_admin());

-- Patient medications
create policy meds_read on public.patient_medications
  for select to authenticated using (
    exists (select 1 from public.patients p where p.id = patient_id and p.user_id = auth.uid())
    or public.has_role('doctor', 'pharmacist', 'chw', 'admin')
  );
create policy meds_write on public.patient_medications
  for all to authenticated using (public.has_role('doctor', 'pharmacist', 'admin'))
  with check (public.has_role('doctor', 'pharmacist', 'admin'));

-- Appointments
create policy appointments_read on public.appointments
  for select to authenticated using (
    doctor_id = auth.uid()
    or exists (select 1 from public.patients p where p.id = patient_id and p.user_id = auth.uid())
    or public.has_role('doctor', 'chw', 'admin')
  );
create policy appointments_insert on public.appointments
  for insert to authenticated with check (
    exists (select 1 from public.patients p where p.id = patient_id and p.user_id = auth.uid())
    or public.has_role('doctor', 'chw', 'admin')
  );
create policy appointments_update on public.appointments
  for update to authenticated using (
    doctor_id = auth.uid()
    or exists (select 1 from public.patients p where p.id = patient_id and p.user_id = auth.uid())
    or public.has_role('doctor', 'admin')
  );

-- Clinical timeline events
create policy timeline_read on public.clinical_timeline_events
  for select to authenticated using (
    exists (select 1 from public.patients p where p.id = patient_id and p.user_id = auth.uid())
    or public.has_role('doctor', 'chw', 'lab', 'pharmacist', 'admin')
  );
create policy timeline_insert on public.clinical_timeline_events
  for insert to authenticated with check (
    public.has_role('doctor', 'chw', 'lab', 'pharmacist', 'admin')
  );

-- Triage assessments
create policy triage_read on public.triage_assessments
  for select to authenticated using (
    submitted_by = auth.uid()
    or exists (select 1 from public.patients p where p.id = patient_id and p.user_id = auth.uid())
    or public.has_role('doctor', 'chw', 'admin')
  );
create policy triage_insert on public.triage_assessments
  for insert to authenticated with check (submitted_by = auth.uid());

-- CHW visits
create policy chw_visits_read on public.chw_visits
  for select to authenticated using (
    chw_id = auth.uid() or public.has_role('doctor', 'government', 'researcher', 'admin')
  );
create policy chw_visits_write on public.chw_visits
  for insert to authenticated with check (chw_id = auth.uid() or public.is_admin());
create policy chw_visits_update on public.chw_visits
  for update to authenticated using (chw_id = auth.uid() or public.has_role('doctor', 'admin'));

-- Imaging scans
create policy imaging_read on public.imaging_scans
  for select to authenticated using (
    exists (select 1 from public.patients p where p.id = patient_id and p.user_id = auth.uid())
    or public.has_role('doctor', 'lab', 'admin')
  );
create policy imaging_write on public.imaging_scans
  for insert to authenticated with check (public.has_role('doctor', 'lab', 'admin'));

-- Pharmacy inventory & batches
create policy pharmacy_read on public.pharmacy_inventory
  for select to authenticated using (true);
create policy pharmacy_write on public.pharmacy_inventory
  for all to authenticated using (public.has_role('pharmacist', 'government', 'admin'))
  with check (public.has_role('pharmacist', 'government', 'admin'));

create policy batches_read on public.medication_batches
  for select to authenticated using (public.has_role('pharmacist', 'doctor', 'government', 'admin'));
create policy batches_write on public.medication_batches
  for all to authenticated using (public.has_role('pharmacist', 'government', 'admin'))
  with check (public.has_role('pharmacist', 'government', 'admin'));

-- Lab specimens & immutable custody logs
create policy lab_specimens_read on public.lab_specimens
  for select to authenticated using (
    exists (select 1 from public.patients p where p.id = patient_id and p.user_id = auth.uid())
    or public.has_role('lab', 'doctor', 'chw', 'admin')
  );
create policy lab_specimens_write on public.lab_specimens
  for all to authenticated using (public.has_role('lab', 'doctor', 'admin'))
  with check (public.has_role('lab', 'doctor', 'admin'));

create policy custody_logs_read on public.specimen_custody_logs
  for select to authenticated using (public.has_role('lab', 'doctor', 'government', 'admin'));
create policy custody_logs_insert on public.specimen_custody_logs
  for insert to authenticated with check (public.has_role('lab', 'doctor', 'chw', 'admin'));

-- Epidemic clusters: aggregate public-health data readable by authenticated users
create policy epidemic_read on public.epidemic_clusters
  for select to authenticated using (true);
create policy epidemic_write on public.epidemic_clusters
  for all to authenticated using (public.has_role('government', 'researcher', 'admin'))
  with check (public.has_role('government', 'researcher', 'admin'));

-- Payment settlements
create policy payments_read on public.payment_settlements
  for select to authenticated using (
    payer_id = auth.uid() or beneficiary_id = auth.uid() or public.is_admin()
  );
create policy payments_insert on public.payment_settlements
  for insert to authenticated with check (payer_id = auth.uid() or public.is_admin());

-- Real-time clinical exchange events
create policy exchange_read on public.clinical_exchange_events
  for select to authenticated using (
    sender_id = auth.uid()
    or target_role = 'all'
    or target_role = public.current_user_role()::text
    or public.is_admin()
  );
create policy exchange_insert on public.clinical_exchange_events
  for insert to authenticated with check (sender_id = auth.uid());
create policy exchange_ack on public.clinical_exchange_events
  for update to authenticated using (
    target_role = 'all' or target_role = public.current_user_role()::text or public.is_admin()
  );

-- Offline sync ledger & SHA-256 audit logs
create policy sync_mutations_read on public.sync_mutations
  for select to authenticated using (
    actor_id = auth.uid() or public.has_role('government', 'admin')
  );
create policy sync_mutations_insert on public.sync_mutations
  for insert to authenticated with check (actor_id = auth.uid() or public.is_admin());

create policy sync_audit_read on public.sync_audit_logs
  for select to authenticated using (
    actor_id = auth.uid() or public.has_role('doctor', 'chw', 'lab', 'pharmacist', 'government', 'admin')
  );
create policy sync_audit_insert on public.sync_audit_logs
  for insert to authenticated with check (actor_id = auth.uid() or public.is_admin());

-- DHIS2 metadata & jobs
create policy dhis2_meta_read on public.dhis2_metadata_map
  for select to authenticated using (public.has_role('doctor', 'chw', 'lab', 'pharmacist', 'government', 'researcher', 'admin'));
create policy dhis2_meta_write on public.dhis2_metadata_map
  for all to authenticated using (public.has_role('government', 'admin'))
  with check (public.has_role('government', 'admin'));

create policy dhis2_jobs_read on public.dhis2_sync_jobs
  for select to authenticated using (
    submitted_by = auth.uid() or public.has_role('government', 'admin')
  );
create policy dhis2_jobs_insert on public.dhis2_sync_jobs
  for insert to authenticated with check (
    submitted_by = auth.uid() or public.has_role('government', 'admin')
  );

-- Immutable security audit logs: admins read only; inserts via server/service_role or actor
create policy security_audit_admin_read on public.security_audit_logs
  for select to authenticated using (public.is_admin());
create policy security_audit_insert on public.security_audit_logs
  for insert to authenticated with check (actor_id = auth.uid() or public.is_admin());

-- -----------------------------------------------------------------------------
-- 8. PERFORMANCE INDEXES
-- -----------------------------------------------------------------------------
create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_country on public.profiles (country_code);
create index if not exists idx_user_notes_user on public.user_notes (user_id, created_at desc);
create index if not exists idx_patients_country on public.patients (country_code);
create index if not exists idx_patients_created_by on public.patients (created_by);
create index if not exists idx_appointments_patient on public.appointments (patient_id, scheduled_at desc);
create index if not exists idx_appointments_doctor on public.appointments (doctor_id, scheduled_at desc);
create index if not exists idx_timeline_patient on public.clinical_timeline_events (patient_id, occurred_at desc);
create index if not exists idx_triage_patient on public.triage_assessments (patient_id, created_at desc);
create index if not exists idx_chw_visits_chw on public.chw_visits (chw_id, status);
create index if not exists idx_imaging_patient on public.imaging_scans (patient_id, scanned_at desc);
create index if not exists idx_pharmacy_facility on public.pharmacy_inventory (facility_id, stock_status);
create index if not exists idx_batches_expiry on public.medication_batches (expiry_date asc);
create index if not exists idx_specimens_patient on public.lab_specimens (patient_id, current_stage);
create index if not exists idx_custody_specimen on public.specimen_custody_logs (specimen_id, recorded_at desc);
create index if not exists idx_epidemic_country on public.epidemic_clusters (country_code, alert_level);
create index if not exists idx_payments_payer on public.payment_settlements (payer_id, created_at desc);
create index if not exists idx_exchange_target on public.clinical_exchange_events (target_role, created_at desc);
create index if not exists idx_sync_entity on public.sync_mutations (entity_type, entity_id);
create index if not exists idx_dhis2_jobs_status on public.dhis2_sync_jobs (status, created_at desc);
create index if not exists idx_security_audit_created on public.security_audit_logs (created_at desc);

-- -----------------------------------------------------------------------------
-- 9. REALTIME PUBLICATION
-- -----------------------------------------------------------------------------
do $$ begin
  alter publication supabase_realtime add table public.clinical_exchange_events;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.sync_mutations;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.epidemic_clusters;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.chw_visits;
exception when duplicate_object then null; end $$;

-- -----------------------------------------------------------------------------
-- 10. STORAGE BUCKETS & ACCESS POLICIES (optional — creates private buckets)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true), ('clinical-imaging', 'clinical-imaging', false)
on conflict (id) do nothing;

create policy avatars_public_read on storage.objects
  for select using (bucket_id = 'avatars');
create policy avatars_owner_upload on storage.objects
  for insert to authenticated with check (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy clinical_imaging_clinical_read on storage.objects
  for select to authenticated using (
    bucket_id = 'clinical-imaging' and public.has_role('doctor', 'lab', 'admin')
  );
create policy clinical_imaging_clinical_upload on storage.objects
  for insert to authenticated with check (
    bucket_id = 'clinical-imaging' and public.has_role('doctor', 'lab', 'admin')
  );

commit;
