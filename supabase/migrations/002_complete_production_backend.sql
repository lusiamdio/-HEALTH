-- =============================================================================
-- !HEALTH — COMPLETE PRODUCTION SUPABASE / POSTGRESQL BACKEND SCHEMA
-- =============================================================================
-- Zero mock/seed data. Fully idempotent & safe to run fresh or after 001.
-- Covers:
--   1. Extensions & strict enum types (all 8 roles + clinical + governance)
--   2. Immutability, updated_at & SHA-256 hash-chaining helpers
--   3. Supabase Auth integration (auth.users triggers, role escalation guards)
--   4. Role access requests, Super Admin promotion RPC & family/guardian links
--   5. WebAuthn / FIDO2 credentials & replay-safe challenges (service_role only)
--   6. Core clinical, CHW, pharmacy, supply hubs, drug verification, lab & imaging
--   7. Payments, escrow & idempotent webhook ledger (service_role only)
--   8. Offline-first idempotent sync ledger & DHIS2/FHIR interoperability
--   9. Complete POPIA/PAIA/GDPR Privacy & Data Governance Centre
--  10. Strict Row-Level Security (RLS) on every single table
--  11. Performance indexes, Realtime publications & Storage bucket policies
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
  create type public.hub_status as enum ('optimal', 'adequate', 'warning', 'critical-stockout');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.specimen_stage as enum ('collection', 'transit', 'reception', 'analysis', 'verified');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('complete', 'settled', 'escrow_cleared', 'pending');
exception when duplicate_object then null; end $$;

-- Safely extend payment_status enum if 001 created it without failed/refunded
alter type public.payment_status add value if not exists 'failed';
alter type public.payment_status add value if not exists 'refunded';

do $$ begin
  create type public.sync_operation as enum ('upsert', 'delete');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.dhis2_mode as enum ('live', 'preview');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.consent_category as enum (
    'essential_service',
    'clinical_care',
    'provider_data_sharing',
    'biometric_authentication',
    'biometric_payments',
    'ai_assisted_triage',
    'anonymized_research',
    'public_health_surveillance',
    'analytics_cookies'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.dsr_type as enum (
    'access', 'correction', 'deletion', 'objection', 'portability', 'consent_withdrawal', 'complaint'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.dsr_status as enum (
    'received', 'identity_verification', 'in_review', 'fulfilled', 'rejected'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.incident_severity as enum ('low', 'medium', 'high', 'critical');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.incident_status as enum (
    'detected', 'contained', 'investigating', 'regulator_notified', 'resolved'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.role_request_status as enum ('pending', 'approved', 'rejected');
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
-- 4. FACILITIES, PROFILES & FULL SUPABASE AUTH INTEGRATION
-- -----------------------------------------------------------------------------
create table if not exists public.facilities (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  facility_type text not null,
  country_code char(2) not null,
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
  country_code char(2) not null default 'ZA',
  country_name text not null default 'South Africa',
  facility_id uuid references public.facilities(id) on delete set null,
  health_facility text,
  specialty text,
  national_health_id_or_license text unique,
  consultation_fee numeric(12,2) check (consultation_fee is null or consultation_fee >= 0),
  currency char(3) not null default 'ZAR',
  telehealth_supported boolean not null default false,
  available_slots text[] not null default '{}',
  avatar_url text,
  bio text,
  email_verified boolean not null default false,
  mfa_enabled boolean not null default false,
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
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Additive upgrades if 001 already ran
alter table public.profiles add column if not exists specialty text;
alter table public.profiles add column if not exists consultation_fee numeric(12,2);
alter table public.profiles add column if not exists currency char(3) not null default 'ZAR';
alter table public.profiles add column if not exists telehealth_supported boolean not null default false;
alter table public.profiles add column if not exists available_slots text[] not null default '{}';
alter table public.profiles add column if not exists mfa_enabled boolean not null default false;

-- Safe RBAC helper functions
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

-- Role assignment requests (non-patient roles require Super Admin verification)
create table if not exists public.role_assignment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  requested_role public.user_role not null check (requested_role <> 'patient'),
  license_or_id text,
  institution_name text,
  justification text,
  status public.role_request_status not null default 'pending',
  reviewed_by uuid references public.profiles(id) on delete set null,
  review_notes text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Prevent self-escalation on privileged profile columns
create or replace function public.protect_profile_privileged_fields()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if coalesce(auth.role(), '') = 'service_role'
     or current_setting('app.trusted_auth_sync', true) = 'on'
     or public.is_admin() then
    return new;
  end if;

  if new.role is distinct from old.role then
    raise exception 'Only a Super Admin can change account roles.';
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

-- Auto-provision profile on signup (ALWAYS defaults role to 'patient')
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_requested_role text;
begin
  insert into public.profiles (
    id, email, full_name, role, country_code, country_name,
    national_health_id_or_license, health_facility, email_verified
  )
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    'patient',
    upper(coalesce(nullif(trim(new.raw_user_meta_data ->> 'country_code'), ''), 'ZA')),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'country_name'), ''), 'South Africa'),
    nullif(trim(new.raw_user_meta_data ->> 'license_or_id'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'health_facility'), ''),
    (new.email_confirmed_at is not null)
  )
  on conflict (id) do nothing;

  v_requested_role := lower(nullif(trim(new.raw_user_meta_data ->> 'requested_role'), ''));
  if v_requested_role is not null
     and v_requested_role in ('chw', 'doctor', 'pharmacist', 'lab', 'government', 'researcher') then
    insert into public.role_assignment_requests (
      user_id, requested_role, license_or_id, institution_name, justification
    )
    values (
      new.id,
      v_requested_role::public.user_role,
      nullif(trim(new.raw_user_meta_data ->> 'license_or_id'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'health_facility'), ''),
      'Submitted during initial registration'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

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

-- -----------------------------------------------------------------------------
-- 5. WEBAUTHN / FIDO2 PASSKEYS & SERVER-ONLY CHALLENGES
-- -----------------------------------------------------------------------------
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
-- 6. CORE CLINICAL, FAMILY/GUARDIAN, PHARMACY, SUPPLY, LAB & IMAGING TABLES
-- -----------------------------------------------------------------------------
create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles(id) on delete set null,
  national_health_id text unique not null,
  full_name text not null,
  date_of_birth date,
  age integer check (age >= 0 and age <= 130),
  sex text check (sex in ('Female', 'Male', 'Other')),
  blood_type text,
  is_minor boolean not null default false,
  location text,
  country_code char(2) not null default 'ZA',
  phone text,
  latitude double precision,
  longitude double precision,
  vitals jsonb not null default '{}'::jsonb,
  conditions text[] not null default '{}',
  allergies text[] not null default '{}',
  immunizations text[] not null default '{}',
  emergency_contact jsonb not null default '{}'::jsonb,
  ai_summary jsonb,
  dhis2_tracked_entity_id text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.patients add column if not exists date_of_birth date;
alter table public.patients add column if not exists is_minor boolean not null default false;

create table if not exists public.family_guardian_links (
  id uuid primary key default gen_random_uuid(),
  guardian_user_id uuid not null references public.profiles(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  relationship text not null check (relationship in ('parent', 'legal_guardian', 'next_of_kin', 'caregiver')),
  proxy_consent_allowed boolean not null default false,
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (guardian_user_id, patient_id)
);

create or replace function public.can_access_own_patient_record(target_patient_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.patients p
    where p.id = target_patient_id and p.user_id = auth.uid()
  )
  or exists (
    select 1 from public.family_guardian_links g
    where g.patient_id = target_patient_id
      and g.guardian_user_id = auth.uid()
      and g.verified_at is not null
      and g.revoked_at is null
  );
$$;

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
  fee_amount numeric(12,2),
  currency char(3) not null default 'ZAR',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.appointments add column if not exists fee_amount numeric(12,2);
alter table public.appointments add column if not exists currency char(3) not null default 'ZAR';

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

create table if not exists public.vitals_history (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  recorded_by uuid references public.profiles(id) on delete set null,
  systolic integer check (systolic is null or systolic between 40 and 300),
  diastolic integer check (diastolic is null or diastolic between 20 and 200),
  heart_rate integer check (heart_rate is null or heart_rate between 20 and 250),
  spo2 numeric(4,1) check (spo2 is null or spo2 between 0 and 100),
  blood_glucose numeric(6,2) check (blood_glucose is null or blood_glucose >= 0),
  temperature_c numeric(4,2) check (temperature_c is null or temperature_c between 25 and 46),
  source text not null default 'manual' check (source in ('manual', 'device', 'clinic')),
  recorded_at timestamptz not null default now()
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
  storage_path text not null,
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
  dosage text,
  form text,
  pack_size text,
  stock_status public.stock_status not null default 'in-stock',
  quantity integer not null default 0 check (quantity >= 0),
  reorder_threshold integer not null default 20,
  unit_price numeric(12,2) not null default 0,
  currency char(3) not null default 'ZAR',
  prescription_required boolean not null default false,
  usage_instructions text,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.pharmacy_inventory add column if not exists dosage text;
alter table public.pharmacy_inventory add column if not exists form text;
alter table public.pharmacy_inventory add column if not exists pack_size text;
alter table public.pharmacy_inventory add column if not exists usage_instructions text;

create table if not exists public.medication_batches (
  id uuid primary key default gen_random_uuid(),
  inventory_id uuid references public.pharmacy_inventory(id) on delete set null,
  facility_id uuid references public.facilities(id) on delete set null,
  batch_number text unique not null,
  gtin_barcode text,
  medicine_name text not null,
  manufacturer text,
  category text not null,
  dosage_form text,
  stock_units integer not null default 0 check (stock_units >= 0),
  unit_cost numeric(12,2) default 0,
  currency char(3) not null default 'ZAR',
  manufacture_date date,
  expiry_date date not null,
  storage_condition text not null default 'Room Temp (<25°C)',
  chemical_assay_status text check (chemical_assay_status in ('verified', 'suspect', 'counterfeit', 'pending')) default 'pending',
  burn_rate_per_day numeric(10,2) default 0,
  is_redistributed boolean not null default false,
  transfer_manifest_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.medication_batches add column if not exists gtin_barcode text;
alter table public.medication_batches add column if not exists manufacturer text;
alter table public.medication_batches add column if not exists chemical_assay_status text default 'pending';

create table if not exists public.regional_supply_hubs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  region text not null,
  country_code char(2) not null,
  hub_type text not null check (hub_type in ('Central Medical Store', 'Provincial Depot', 'Zonal Health Warehouse', 'Frontier Care Store')),
  latitude double precision not null,
  longitude double precision not null,
  overall_health_score integer check (overall_health_score between 0 and 100) default 100,
  overall_status public.hub_status not null default 'optimal',
  average_days_of_stock integer not null default 0,
  facilities_supplied integer not null default 0,
  population_served text,
  lead_time_days integer not null default 0,
  drone_delivery_active boolean not null default false,
  active_dispatches_count integer not null default 0,
  last_delivery_received timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.hub_medicine_stock (
  id uuid primary key default gen_random_uuid(),
  hub_id uuid not null references public.regional_supply_hubs(id) on delete cascade,
  medicine_name text not null,
  category text not null,
  stock_units integer not null default 0 check (stock_units >= 0),
  buffer_threshold_units integer not null default 0,
  days_of_stock_remaining integer not null default 0,
  daily_consumption_units integer not null default 0,
  status text not null check (status in ('optimal', 'adequate', 'warning', 'critical')) default 'optimal',
  cold_chain_required boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.seasonal_demand_forecasts (
  id uuid primary key default gen_random_uuid(),
  medicine_name text not null,
  category text not null,
  unit text not null,
  country_code char(2) not null,
  month_iso text not null,
  actual_usage integer,
  forecast_demand integer not null,
  safety_buffer integer not null default 0,
  upper_band integer,
  lower_band integer,
  rainfall_mm numeric(8,2),
  disease_index numeric(6,2),
  primary_risk_disease text,
  created_at timestamptz not null default now(),
  unique (medicine_name, country_code, month_iso)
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

create table if not exists public.health_equity_regions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country_code char(2) not null,
  population text,
  doctor_ratio text,
  facilities_count integer not null default 0,
  facility_density text check (facility_density in ('Low', 'Moderate', 'Adequate')),
  avg_travel_time_minutes integer,
  disease_burden text check (disease_burden in ('High', 'Moderate', 'Low')),
  priority_score integer check (priority_score between 0 and 100),
  recommended_interventions text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists public.clinical_exchange_events (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_role public.user_role not null,
  target_role text not null,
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
-- 7. PAYMENTS, ESCROW & IDEMPOTENT WEBHOOK LEDGER
-- -----------------------------------------------------------------------------
create table if not exists public.payment_settlements (
  id uuid primary key default gen_random_uuid(),
  settlement_number text unique not null,
  payer_id uuid not null references public.profiles(id) on delete restrict,
  beneficiary_id uuid references public.profiles(id) on delete set null,
  appointment_id uuid references public.appointments(id) on delete set null,
  category text not null check (category in ('doctor_consultation', 'self_medication')),
  title text not null,
  amount numeric(14,2) not null check (amount >= 0),
  currency char(3) not null default 'ZAR',
  fee_breakdown jsonb not null default '{}'::jsonb,
  payment_method text not null check (
    payment_method in ('mpesa', 'mtn_momo', 'airtel_money', 'orange_money', 'card', 'sovereign_wallet')
  ),
  provider_transaction_id text unique,
  payment_reference text,
  status public.payment_status not null default 'pending',
  transaction_hash text not null,
  qr_code_token text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.payment_settlements add column if not exists provider_transaction_id text;
alter table public.payment_settlements add column if not exists updated_at timestamptz not null default now();

create table if not exists public.payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('mpesa', 'flutterwave', 'stripe', 'other')),
  external_event_id text not null,
  payload jsonb not null,
  signature_verified boolean not null default false,
  processed_at timestamptz not null default now(),
  unique (provider, external_event_id)
);

-- -----------------------------------------------------------------------------
-- 8. OFFLINE SYNC LEDGER & DHIS2/FHIR INTEROPERABILITY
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
  mode public.dhis2_mode not null default 'live',
  status text not null default 'QUEUED',
  record_count integer not null default 0,
  stats jsonb not null default '{}'::jsonb,
  validation_report jsonb not null default '{}'::jsonb,
  sha256_hash text,
  submitted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 9. PRIVACY & DATA GOVERNANCE CENTRE (POPIA / PAIA / NHA / GDPR)
-- -----------------------------------------------------------------------------
create table if not exists public.policy_acknowledgements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  policy_slug text not null,
  policy_version text not null,
  ip_hash text,
  acknowledged_at timestamptz not null default now(),
  unique (user_id, policy_slug, policy_version)
);

create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category public.consent_category not null,
  granted boolean not null default false,
  legal_basis text not null default 'explicit_consent',
  policy_version text not null default '1.0',
  authorization_method text not null default 'explicit_checkbox'
    check (authorization_method in ('explicit_checkbox', 'biometric', 'passkey', 'guardian_signature', 'system_essential')),
  expires_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, category)
);

create table if not exists public.consent_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category public.consent_category not null,
  previous_state boolean,
  new_state boolean not null,
  authorization_method text not null,
  policy_version text not null,
  reason text,
  recorded_at timestamptz not null default now()
);

create table if not exists public.authorized_providers (
  id uuid primary key default gen_random_uuid(),
  patient_user_id uuid not null references public.profiles(id) on delete cascade,
  provider_name text not null,
  facility_name text not null default 'Authorized Care Facility',
  role_label text not null default 'Healthcare Provider',
  scope_summary text not null,
  access_granted boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.data_subject_requests (
  id uuid primary key default gen_random_uuid(),
  reference_number text unique not null default ('DSR-' || to_char(now(), 'YYYY') || '-' || lpad(floor(random() * 100000)::text, 5, '0')),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  request_type public.dsr_type not null,
  subject text not null,
  details text not null,
  status public.dsr_status not null default 'received',
  assigned_to uuid references public.profiles(id) on delete set null,
  due_date timestamptz not null default (now() + interval '30 days'),
  resolution_notes text,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.security_incidents (
  id uuid primary key default gen_random_uuid(),
  incident_code text unique not null default ('INC-' || to_char(now(), 'YYYY') || '-' || lpad(floor(random() * 100000)::text, 5, '0')),
  reported_by uuid references public.profiles(id) on delete set null,
  title text not null,
  description text not null default '',
  severity public.incident_severity not null,
  status public.incident_status not null default 'detected',
  affected_records_estimate integer,
  data_categories text[] not null default '{}',
  regulator_notified_at timestamptz,
  subjects_notified_at timestamptz,
  containment_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.data_inventory_ropa (
  id uuid primary key default gen_random_uuid(),
  activity_name text not null,
  data_categories text[] not null default '{}',
  purpose text not null,
  lawful_basis text not null,
  retention_period text not null,
  storage_region text not null,
  cross_border boolean not null default false,
  dpo_owner text,
  updated_at timestamptz not null default now()
);

create table if not exists public.operator_register (
  id uuid primary key default gen_random_uuid(),
  vendor_name text not null,
  service_role text not null,
  hosting_region text not null,
  data_processed text[] not null default '{}',
  dpa_signed boolean not null default false,
  dpa_signed_date date,
  security_certification text,
  next_review_date date,
  updated_at timestamptz not null default now()
);

create table if not exists public.retention_schedules (
  id uuid primary key default gen_random_uuid(),
  record_category text unique not null,
  retention_period text not null,
  legal_authority text not null,
  disposal_method text not null,
  legal_hold_active boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.international_transfers (
  id uuid primary key default gen_random_uuid(),
  recipient_country text not null,
  recipient_entity text not null,
  data_categories text[] not null default '{}',
  transfer_mechanism text not null,
  adequacy_status text not null,
  review_date date,
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_model_inventory (
  id uuid primary key default gen_random_uuid(),
  model_name text not null,
  version text not null,
  clinical_purpose text not null,
  risk_tier text not null check (risk_tier in ('low', 'moderate', 'high', 'critical')),
  human_oversight_required boolean not null default true,
  bias_audit_date date,
  status text not null default 'review' check (status in ('approved', 'review', 'suspended', 'retired')),
  documentation_url text,
  updated_at timestamptz not null default now()
);

create table if not exists public.compliance_checklist (
  id uuid primary key default gen_random_uuid(),
  framework text not null,
  control_code text unique not null,
  requirement text not null,
  status text not null default 'pending' check (status in ('compliant', 'in_progress', 'pending', 'non_applicable')),
  owner text,
  evidence_note text,
  reviewed_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.privacy_audit_logs (
  seq bigserial primary key,
  audit_id text unique not null default ('AUD-' || to_char(now(), 'YYYY') || '-' || lpad(floor(random() * 1000000)::text, 6, '0')),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role public.user_role,
  event_type text not null,
  resource_type text not null,
  resource_id text,
  details jsonb not null default '{}'::jsonb,
  prev_hash text not null,
  integrity_hash text not null,
  created_at timestamptz not null default now()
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

-- Advisory-locked SHA-256 hash chain for privacy_audit_logs
create or replace function public.compute_privacy_audit_hash()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prev text;
begin
  perform pg_advisory_xact_lock(78234109);
  select coalesce(
    (select integrity_hash from public.privacy_audit_logs order by seq desc limit 1),
    'genesis'
  ) into v_prev;

  new.prev_hash := v_prev;
  new.created_at := now();
  new.integrity_hash := encode(
    digest(
      v_prev || '|' || coalesce(new.actor_id::text, '') || '|' || new.event_type || '|' ||
      new.resource_type || '|' || coalesce(new.resource_id, '') || '|' ||
      coalesce(new.details::text, '{}') || '|' || new.created_at::text,
      'sha256'
    ),
    'hex'
  );
  return new;
end;
$$;

drop trigger if exists trg_privacy_audit_chain on public.privacy_audit_logs;
create trigger trg_privacy_audit_chain
  before insert on public.privacy_audit_logs
  for each row execute function public.compute_privacy_audit_hash();

-- Append-only immutability triggers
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

drop trigger if exists trg_immutable_privacy_audit on public.privacy_audit_logs;
create trigger trg_immutable_privacy_audit
  before update or delete on public.privacy_audit_logs
  for each row execute function public.prevent_mutation_on_append_only();

drop trigger if exists trg_immutable_consent_events on public.consent_events;
create trigger trg_immutable_consent_events
  before update or delete on public.consent_events
  for each row execute function public.prevent_mutation_on_append_only();

-- Defense-in-depth SQL privilege revocation on append-only tables
revoke update, delete, truncate on public.privacy_audit_logs from anon, authenticated;
revoke update, delete, truncate on public.security_audit_logs from anon, authenticated;
revoke update, delete, truncate on public.sync_audit_logs from anon, authenticated;
revoke update, delete, truncate on public.specimen_custody_logs from anon, authenticated;
revoke update, delete, truncate on public.consent_events from anon, authenticated;

-- Automatic consent_events + privacy_audit_logs recording
create or replace function public.log_consent_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.consent_events (
    user_id, category, previous_state, new_state, authorization_method, policy_version
  )
  values (
    new.user_id,
    new.category,
    case when tg_op = 'UPDATE' then old.granted else null end,
    new.granted,
    new.authorization_method,
    new.policy_version
  );

  insert into public.privacy_audit_logs (
    actor_id, actor_role, event_type, resource_type, resource_id, details
  )
  values (
    auth.uid(),
    public.current_user_role(),
    case when new.granted then 'CONSENT_GRANTED' else 'CONSENT_WITHDRAWN' end,
    'consent_record',
    new.category::text,
    jsonb_build_object('policyVersion', new.policy_version, 'method', new.authorization_method)
  );
  return new;
end;
$$;

drop trigger if exists trg_log_consent_change on public.consent_records;
create trigger trg_log_consent_change
  after insert or update on public.consent_records
  for each row execute function public.log_consent_change();

-- Super Admin-only audited role assignment RPC
create or replace function public.admin_set_user_role(
  target_user_id uuid,
  new_role public.user_role,
  reason text default ''
)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_old_role public.user_role;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: only a Super Admin may assign roles.';
  end if;

  select role into v_old_role from public.profiles where id = target_user_id;
  if v_old_role is null then
    raise exception 'Target user profile not found.';
  end if;

  update public.profiles set role = new_role, updated_at = now() where id = target_user_id;

  insert into public.privacy_audit_logs (
    actor_id, actor_role, event_type, resource_type, resource_id, details
  )
  values (
    auth.uid(),
    'admin',
    'ROLE_ASSIGNMENT_CHANGED',
    'profile',
    target_user_id::text,
    jsonb_build_object('fromRole', v_old_role, 'toRole', new_role, 'reason', reason)
  );
end;
$$;

revoke all on function public.admin_set_user_role(uuid, public.user_role, text) from public;
grant execute on function public.admin_set_user_role(uuid, public.user_role, text) to authenticated;

-- Standard updated_at triggers
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'facilities', 'role_assignment_requests', 'user_notes', 'patients',
    'patient_medications', 'appointments', 'chw_visits', 'pharmacy_inventory',
    'medication_batches', 'regional_supply_hubs', 'hub_medicine_stock',
    'lab_specimens', 'epidemic_clusters', 'health_equity_regions',
    'payment_settlements', 'dhis2_metadata_map', 'dhis2_sync_jobs',
    'consent_records', 'authorized_providers', 'data_subject_requests',
    'security_incidents', 'data_inventory_ropa', 'operator_register',
    'retention_schedules', 'international_transfers', 'ai_model_inventory',
    'compliance_checklist'
  ] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I;', tbl, tbl);
    execute format('create trigger trg_%I_updated_at before update on public.%I for each row execute function public.handle_updated_at();', tbl, tbl);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- 10. ROW-LEVEL SECURITY (RLS) ON EVERY TABLE
-- -----------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'facilities', 'profiles', 'role_assignment_requests', 'user_notes',
    'webauthn_credentials', 'webauthn_challenges', 'patients',
    'family_guardian_links', 'patient_medications', 'appointments',
    'clinical_timeline_events', 'vitals_history', 'triage_assessments',
    'chw_visits', 'imaging_scans', 'pharmacy_inventory', 'medication_batches',
    'regional_supply_hubs', 'hub_medicine_stock', 'seasonal_demand_forecasts',
    'lab_specimens', 'specimen_custody_logs', 'epidemic_clusters',
    'health_equity_regions', 'clinical_exchange_events', 'payment_settlements',
    'payment_webhook_events', 'sync_mutations', 'sync_audit_logs',
    'dhis2_metadata_map', 'dhis2_sync_jobs', 'policy_acknowledgements',
    'consent_records', 'consent_events', 'authorized_providers',
    'data_subject_requests', 'security_incidents', 'data_inventory_ropa',
    'operator_register', 'retention_schedules', 'international_transfers',
    'ai_model_inventory', 'compliance_checklist', 'privacy_audit_logs',
    'security_audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security;', tbl);
  end loop;
end $$;

-- Facilities
drop policy if exists facilities_read on public.facilities;
create policy facilities_read on public.facilities for select to authenticated using (true);
drop policy if exists facilities_admin_write on public.facilities;
create policy facilities_admin_write on public.facilities for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (
  id = auth.uid() or public.has_role('doctor', 'chw', 'pharmacist', 'lab', 'government', 'admin')
);
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- Role assignment requests
drop policy if exists role_requests_read on public.role_assignment_requests;
create policy role_requests_read on public.role_assignment_requests for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists role_requests_insert on public.role_assignment_requests;
create policy role_requests_insert on public.role_assignment_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending');
drop policy if exists role_requests_admin_update on public.role_assignment_requests;
create policy role_requests_admin_update on public.role_assignment_requests for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Private notes
drop policy if exists user_notes_owner_all on public.user_notes;
create policy user_notes_owner_all on public.user_notes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- WebAuthn credentials
drop policy if exists webauthn_creds_read_own on public.webauthn_credentials;
create policy webauthn_creds_read_own on public.webauthn_credentials for select to authenticated
  using (user_id = auth.uid());
drop policy if exists webauthn_creds_delete_own on public.webauthn_credentials;
create policy webauthn_creds_delete_own on public.webauthn_credentials for delete to authenticated
  using (user_id = auth.uid());

-- Patients & Family/Guardian links
drop policy if exists patients_read on public.patients;
create policy patients_read on public.patients for select to authenticated using (
  public.can_access_own_patient_record(id)
  or created_by = auth.uid()
  or public.has_role('doctor', 'chw', 'lab', 'pharmacist', 'admin')
);
drop policy if exists patients_insert on public.patients;
create policy patients_insert on public.patients for insert to authenticated with check (
  user_id = auth.uid() or public.has_role('doctor', 'chw', 'admin')
);
drop policy if exists patients_update on public.patients;
create policy patients_update on public.patients for update to authenticated using (
  public.can_access_own_patient_record(id) or public.has_role('doctor', 'chw', 'admin')
) with check (
  public.can_access_own_patient_record(id) or public.has_role('doctor', 'chw', 'admin')
);
drop policy if exists patients_delete_admin on public.patients;
create policy patients_delete_admin on public.patients for delete to authenticated using (public.is_admin());

drop policy if exists guardian_links_read on public.family_guardian_links;
create policy guardian_links_read on public.family_guardian_links for select to authenticated
  using (guardian_user_id = auth.uid() or public.has_role('doctor', 'admin'));
drop policy if exists guardian_links_insert on public.family_guardian_links;
create policy guardian_links_insert on public.family_guardian_links for insert to authenticated
  with check (guardian_user_id = auth.uid() and verified_at is null);
drop policy if exists guardian_links_admin_manage on public.family_guardian_links;
create policy guardian_links_admin_manage on public.family_guardian_links for update to authenticated
  using (public.has_role('doctor', 'admin')) with check (public.has_role('doctor', 'admin'));

-- Patient clinical records
drop policy if exists meds_read on public.patient_medications;
create policy meds_read on public.patient_medications for select to authenticated using (
  public.can_access_own_patient_record(patient_id) or public.has_role('doctor', 'pharmacist', 'chw', 'admin')
);
drop policy if exists meds_write on public.patient_medications;
create policy meds_write on public.patient_medications for all to authenticated
  using (public.has_role('doctor', 'pharmacist', 'admin'))
  with check (public.has_role('doctor', 'pharmacist', 'admin'));

drop policy if exists appointments_read on public.appointments;
create policy appointments_read on public.appointments for select to authenticated using (
  doctor_id = auth.uid()
  or public.can_access_own_patient_record(patient_id)
  or public.has_role('doctor', 'chw', 'admin')
);
drop policy if exists appointments_insert on public.appointments;
create policy appointments_insert on public.appointments for insert to authenticated with check (
  public.can_access_own_patient_record(patient_id) or public.has_role('doctor', 'chw', 'admin')
);
drop policy if exists appointments_update on public.appointments;
create policy appointments_update on public.appointments for update to authenticated using (
  doctor_id = auth.uid()
  or public.can_access_own_patient_record(patient_id)
  or public.has_role('doctor', 'admin')
);

drop policy if exists timeline_read on public.clinical_timeline_events;
create policy timeline_read on public.clinical_timeline_events for select to authenticated using (
  public.can_access_own_patient_record(patient_id)
  or public.has_role('doctor', 'chw', 'lab', 'pharmacist', 'admin')
);
drop policy if exists timeline_insert on public.clinical_timeline_events;
create policy timeline_insert on public.clinical_timeline_events for insert to authenticated with check (
  public.has_role('doctor', 'chw', 'lab', 'pharmacist', 'admin')
);

drop policy if exists vitals_read on public.vitals_history;
create policy vitals_read on public.vitals_history for select to authenticated using (
  public.can_access_own_patient_record(patient_id) or public.has_role('doctor', 'chw', 'admin')
);
drop policy if exists vitals_insert on public.vitals_history;
create policy vitals_insert on public.vitals_history for insert to authenticated with check (
  public.can_access_own_patient_record(patient_id) or public.has_role('doctor', 'chw', 'admin')
);

drop policy if exists triage_read on public.triage_assessments;
create policy triage_read on public.triage_assessments for select to authenticated using (
  submitted_by = auth.uid()
  or (patient_id is not null and public.can_access_own_patient_record(patient_id))
  or public.has_role('doctor', 'chw', 'admin')
);
drop policy if exists triage_insert on public.triage_assessments;
create policy triage_insert on public.triage_assessments for insert to authenticated with check (submitted_by = auth.uid());

-- CHW visits
drop policy if exists chw_visits_read on public.chw_visits;
create policy chw_visits_read on public.chw_visits for select to authenticated using (
  chw_id = auth.uid() or public.has_role('doctor', 'government', 'researcher', 'admin')
);
drop policy if exists chw_visits_write on public.chw_visits;
create policy chw_visits_write on public.chw_visits for insert to authenticated
  with check (chw_id = auth.uid() or public.is_admin());
drop policy if exists chw_visits_update on public.chw_visits;
create policy chw_visits_update on public.chw_visits for update to authenticated
  using (chw_id = auth.uid() or public.has_role('doctor', 'admin'));

-- Imaging scans
drop policy if exists imaging_read on public.imaging_scans;
create policy imaging_read on public.imaging_scans for select to authenticated using (
  public.can_access_own_patient_record(patient_id) or public.has_role('doctor', 'lab', 'admin')
);
drop policy if exists imaging_write on public.imaging_scans;
create policy imaging_write on public.imaging_scans for insert to authenticated
  with check (public.has_role('doctor', 'lab', 'admin'));

-- Pharmacy, batches, supply hubs & forecasts
drop policy if exists pharmacy_read on public.pharmacy_inventory;
create policy pharmacy_read on public.pharmacy_inventory for select to authenticated using (true);
drop policy if exists pharmacy_write on public.pharmacy_inventory;
create policy pharmacy_write on public.pharmacy_inventory for all to authenticated
  using (public.has_role('pharmacist', 'government', 'admin'))
  with check (public.has_role('pharmacist', 'government', 'admin'));

drop policy if exists batches_read on public.medication_batches;
create policy batches_read on public.medication_batches for select to authenticated
  using (public.has_role('pharmacist', 'doctor', 'government', 'admin'));
drop policy if exists batches_write on public.medication_batches;
create policy batches_write on public.medication_batches for all to authenticated
  using (public.has_role('pharmacist', 'government', 'admin'))
  with check (public.has_role('pharmacist', 'government', 'admin'));

drop policy if exists hubs_read on public.regional_supply_hubs;
create policy hubs_read on public.regional_supply_hubs for select to authenticated
  using (public.has_role('pharmacist', 'doctor', 'government', 'researcher', 'admin'));
drop policy if exists hubs_write on public.regional_supply_hubs;
create policy hubs_write on public.regional_supply_hubs for all to authenticated
  using (public.has_role('pharmacist', 'government', 'admin'))
  with check (public.has_role('pharmacist', 'government', 'admin'));

drop policy if exists hub_stock_read on public.hub_medicine_stock;
create policy hub_stock_read on public.hub_medicine_stock for select to authenticated
  using (public.has_role('pharmacist', 'doctor', 'government', 'researcher', 'admin'));
drop policy if exists hub_stock_write on public.hub_medicine_stock;
create policy hub_stock_write on public.hub_medicine_stock for all to authenticated
  using (public.has_role('pharmacist', 'government', 'admin'))
  with check (public.has_role('pharmacist', 'government', 'admin'));

drop policy if exists forecasts_read on public.seasonal_demand_forecasts;
create policy forecasts_read on public.seasonal_demand_forecasts for select to authenticated
  using (public.has_role('pharmacist', 'government', 'researcher', 'admin'));
drop policy if exists forecasts_write on public.seasonal_demand_forecasts;
create policy forecasts_write on public.seasonal_demand_forecasts for all to authenticated
  using (public.has_role('government', 'researcher', 'admin'))
  with check (public.has_role('government', 'researcher', 'admin'));

-- Lab specimens & custody logs
drop policy if exists lab_specimens_read on public.lab_specimens;
create policy lab_specimens_read on public.lab_specimens for select to authenticated using (
  public.can_access_own_patient_record(patient_id) or public.has_role('lab', 'doctor', 'chw', 'admin')
);
drop policy if exists lab_specimens_write on public.lab_specimens;
create policy lab_specimens_write on public.lab_specimens for all to authenticated
  using (public.has_role('lab', 'doctor', 'admin'))
  with check (public.has_role('lab', 'doctor', 'admin'));

drop policy if exists custody_logs_read on public.specimen_custody_logs;
create policy custody_logs_read on public.specimen_custody_logs for select to authenticated
  using (public.has_role('lab', 'doctor', 'government', 'admin'));
drop policy if exists custody_logs_insert on public.specimen_custody_logs;
create policy custody_logs_insert on public.specimen_custody_logs for insert to authenticated
  with check (public.has_role('lab', 'doctor', 'chw', 'admin'));

-- Epidemic clusters & equity
drop policy if exists epidemic_read on public.epidemic_clusters;
create policy epidemic_read on public.epidemic_clusters for select to authenticated using (true);
drop policy if exists epidemic_write on public.epidemic_clusters;
create policy epidemic_write on public.epidemic_clusters for all to authenticated
  using (public.has_role('government', 'researcher', 'admin'))
  with check (public.has_role('government', 'researcher', 'admin'));

drop policy if exists equity_read on public.health_equity_regions;
create policy equity_read on public.health_equity_regions for select to authenticated
  using (public.has_role('government', 'researcher', 'doctor', 'admin'));
drop policy if exists equity_write on public.health_equity_regions;
create policy equity_write on public.health_equity_regions for all to authenticated
  using (public.has_role('government', 'admin'))
  with check (public.has_role('government', 'admin'));

-- Exchange & payments
drop policy if exists exchange_read on public.clinical_exchange_events;
create policy exchange_read on public.clinical_exchange_events for select to authenticated using (
  sender_id = auth.uid()
  or target_role = 'all'
  or target_role = public.current_user_role()::text
  or public.is_admin()
);
drop policy if exists exchange_insert on public.clinical_exchange_events;
create policy exchange_insert on public.clinical_exchange_events for insert to authenticated
  with check (sender_id = auth.uid());
drop policy if exists exchange_ack on public.clinical_exchange_events;
create policy exchange_ack on public.clinical_exchange_events for update to authenticated using (
  target_role = 'all' or target_role = public.current_user_role()::text or public.is_admin()
);

drop policy if exists payments_read on public.payment_settlements;
create policy payments_read on public.payment_settlements for select to authenticated using (
  payer_id = auth.uid() or beneficiary_id = auth.uid() or public.is_admin()
);
drop policy if exists payments_insert on public.payment_settlements;
create policy payments_insert on public.payment_settlements for insert to authenticated
  with check (payer_id = auth.uid() or public.is_admin());

-- Sync & DHIS2
drop policy if exists sync_mutations_read on public.sync_mutations;
create policy sync_mutations_read on public.sync_mutations for select to authenticated
  using (actor_id = auth.uid() or public.has_role('government', 'admin'));
drop policy if exists sync_mutations_insert on public.sync_mutations;
create policy sync_mutations_insert on public.sync_mutations for insert to authenticated
  with check (actor_id = auth.uid() or public.is_admin());

drop policy if exists sync_audit_read on public.sync_audit_logs;
create policy sync_audit_read on public.sync_audit_logs for select to authenticated
  using (actor_id = auth.uid() or public.has_role('doctor', 'chw', 'lab', 'pharmacist', 'government', 'admin'));
drop policy if exists sync_audit_insert on public.sync_audit_logs;
create policy sync_audit_insert on public.sync_audit_logs for insert to authenticated
  with check (actor_id = auth.uid() or public.is_admin());

drop policy if exists dhis2_meta_read on public.dhis2_metadata_map;
create policy dhis2_meta_read on public.dhis2_metadata_map for select to authenticated
  using (public.has_role('doctor', 'chw', 'lab', 'pharmacist', 'government', 'researcher', 'admin'));
drop policy if exists dhis2_meta_write on public.dhis2_metadata_map;
create policy dhis2_meta_write on public.dhis2_metadata_map for all to authenticated
  using (public.has_role('government', 'admin')) with check (public.has_role('government', 'admin'));

drop policy if exists dhis2_jobs_read on public.dhis2_sync_jobs;
create policy dhis2_jobs_read on public.dhis2_sync_jobs for select to authenticated
  using (submitted_by = auth.uid() or public.has_role('government', 'admin'));
drop policy if exists dhis2_jobs_insert on public.dhis2_sync_jobs;
create policy dhis2_jobs_insert on public.dhis2_sync_jobs for insert to authenticated
  with check (submitted_by = auth.uid() or public.has_role('government', 'admin'));

-- Privacy, Consent, DSR, Incidents & Transparency Registers
drop policy if exists policy_ack_own on public.policy_acknowledgements;
create policy policy_ack_own on public.policy_acknowledgements for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid());

drop policy if exists consent_read on public.consent_records;
create policy consent_read on public.consent_records for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists consent_upsert on public.consent_records;
create policy consent_upsert on public.consent_records for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists consent_update on public.consent_records;
create policy consent_update on public.consent_records for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists consent_events_read on public.consent_events;
create policy consent_events_read on public.consent_events for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists authorized_providers_own on public.authorized_providers;
create policy authorized_providers_own on public.authorized_providers for all to authenticated
  using (patient_user_id = auth.uid() or public.is_admin())
  with check (patient_user_id = auth.uid() or public.is_admin());

drop policy if exists dsr_read on public.data_subject_requests;
create policy dsr_read on public.data_subject_requests for select to authenticated
  using (requester_id = auth.uid() or public.is_admin());
drop policy if exists dsr_insert on public.data_subject_requests;
create policy dsr_insert on public.data_subject_requests for insert to authenticated
  with check (requester_id = auth.uid() and status = 'received');
drop policy if exists dsr_admin_update on public.data_subject_requests;
create policy dsr_admin_update on public.data_subject_requests for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists incidents_insert on public.security_incidents;
create policy incidents_insert on public.security_incidents for insert to authenticated
  with check (reported_by = auth.uid());
drop policy if exists incidents_admin_read on public.security_incidents;
create policy incidents_admin_read on public.security_incidents for select to authenticated
  using (reported_by = auth.uid() or public.is_admin());
drop policy if exists incidents_admin_update on public.security_incidents;
create policy incidents_admin_update on public.security_incidents for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'data_inventory_ropa', 'operator_register', 'retention_schedules',
    'international_transfers', 'ai_model_inventory', 'compliance_checklist'
  ] loop
    execute format('drop policy if exists %I_read on public.%I;', tbl, tbl);
    execute format('create policy %I_read on public.%I for select to authenticated using (true);', tbl, tbl);
    execute format('drop policy if exists %I_admin_write on public.%I;', tbl, tbl);
    execute format('create policy %I_admin_write on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin());', tbl, tbl);
  end loop;
end $$;

drop policy if exists privacy_audit_admin_read on public.privacy_audit_logs;
create policy privacy_audit_admin_read on public.privacy_audit_logs for select to authenticated
  using (public.is_admin());
drop policy if exists privacy_audit_insert on public.privacy_audit_logs;
create policy privacy_audit_insert on public.privacy_audit_logs for insert to authenticated
  with check (actor_id = auth.uid() or public.is_admin());

drop policy if exists security_audit_admin_read on public.security_audit_logs;
create policy security_audit_admin_read on public.security_audit_logs for select to authenticated
  using (public.is_admin());
drop policy if exists security_audit_insert on public.security_audit_logs;
create policy security_audit_insert on public.security_audit_logs for insert to authenticated
  with check (actor_id = auth.uid() or public.is_admin());

-- -----------------------------------------------------------------------------
-- 11. PERFORMANCE INDEXES
-- -----------------------------------------------------------------------------
create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_country on public.profiles (country_code);
create index if not exists idx_role_requests_status on public.role_assignment_requests (status, created_at desc);
create index if not exists idx_user_notes_user on public.user_notes (user_id, created_at desc);
create index if not exists idx_patients_country on public.patients (country_code);
create index if not exists idx_guardian_links_guardian on public.family_guardian_links (guardian_user_id);
create index if not exists idx_guardian_links_patient on public.family_guardian_links (patient_id);
create index if not exists idx_appointments_patient on public.appointments (patient_id, scheduled_at desc);
create index if not exists idx_appointments_doctor on public.appointments (doctor_id, scheduled_at desc);
create index if not exists idx_timeline_patient on public.clinical_timeline_events (patient_id, occurred_at desc);
create index if not exists idx_vitals_patient on public.vitals_history (patient_id, recorded_at desc);
create index if not exists idx_triage_patient on public.triage_assessments (patient_id, created_at desc);
create index if not exists idx_chw_visits_chw on public.chw_visits (chw_id, status);
create index if not exists idx_imaging_patient on public.imaging_scans (patient_id, scanned_at desc);
create index if not exists idx_pharmacy_facility on public.pharmacy_inventory (facility_id, stock_status);
create index if not exists idx_batches_expiry on public.medication_batches (expiry_date asc);
create index if not exists idx_hubs_country on public.regional_supply_hubs (country_code, overall_status);
create index if not exists idx_specimens_patient on public.lab_specimens (patient_id, current_stage);
create index if not exists idx_custody_specimen on public.specimen_custody_logs (specimen_id, recorded_at desc);
create index if not exists idx_epidemic_country on public.epidemic_clusters (country_code, alert_level);
create index if not exists idx_payments_payer on public.payment_settlements (payer_id, created_at desc);
create index if not exists idx_exchange_target on public.clinical_exchange_events (target_role, created_at desc);
create index if not exists idx_sync_entity on public.sync_mutations (entity_type, entity_id);
create index if not exists idx_dhis2_jobs_status on public.dhis2_sync_jobs (status, created_at desc);
create index if not exists idx_consent_user on public.consent_records (user_id, category);
create index if not exists idx_dsr_requester on public.data_subject_requests (requester_id, status);
create index if not exists idx_incidents_status on public.security_incidents (status, severity);
create index if not exists idx_privacy_audit_created on public.privacy_audit_logs (created_at desc);
create index if not exists idx_security_audit_created on public.security_audit_logs (created_at desc);

-- -----------------------------------------------------------------------------
-- 12. REALTIME PUBLICATIONS
-- -----------------------------------------------------------------------------
do $$ begin alter publication supabase_realtime add table public.clinical_exchange_events; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.sync_mutations; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.epidemic_clusters; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.chw_visits; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.data_subject_requests; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.security_incidents; exception when duplicate_object then null; end $$;

-- -----------------------------------------------------------------------------
-- 13. STORAGE BUCKETS & ACCESS POLICIES
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', true),
  ('clinical-imaging', 'clinical-imaging', false),
  ('compliance-docs', 'compliance-docs', false)
on conflict (id) do nothing;

drop policy if exists avatars_public_read on storage.objects;
create policy avatars_public_read on storage.objects
  for select using (bucket_id = 'avatars');

drop policy if exists avatars_owner_upload on storage.objects;
create policy avatars_owner_upload on storage.objects
  for insert to authenticated with check (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists clinical_imaging_read on storage.objects;
create policy clinical_imaging_read on storage.objects
  for select to authenticated using (
    bucket_id = 'clinical-imaging' and (
      public.has_role('doctor', 'lab', 'admin')
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

drop policy if exists clinical_imaging_upload on storage.objects;
create policy clinical_imaging_upload on storage.objects
  for insert to authenticated with check (
    bucket_id = 'clinical-imaging' and public.has_role('doctor', 'lab', 'admin')
  );

drop policy if exists compliance_docs_admin_all on storage.objects;
create policy compliance_docs_admin_all on storage.objects
  for all to authenticated using (
    bucket_id = 'compliance-docs' and public.is_admin()
  ) with check (
    bucket_id = 'compliance-docs' and public.is_admin()
  );

commit;
