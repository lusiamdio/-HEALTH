import { UserRole } from '../types';
import { ActivePage } from '../components/Sidebar';

/**
 * Single source of truth for strict role-based access control (RBAC).
 * Only the Super Admin ('admin') has unrestricted platform access and
 * full management over all other roles and workspaces.
 */

export const ASSIGNABLE_SELF_REGISTER_ROLES: UserRole[] = [
  'patient',
  'doctor',
  'chw',
  'pharmacist',
  'lab',
  'government',
  'researcher',
];

export const ALL_PLATFORM_ROLES: UserRole[] = [
  'patient',
  'doctor',
  'chw',
  'pharmacist',
  'lab',
  'government',
  'researcher',
  'admin',
];

export function isSuperAdminRole(role?: UserRole | null): boolean {
  return role === 'admin';
}

export function canSelfRegisterRole(role: UserRole): boolean {
  return ASSIGNABLE_SELF_REGISTER_ROLES.includes(role);
}

/**
 * Strictly assigned secondary portal pages per role.
 * Any page outside a role's assigned list is blocked unless the
 * authenticated session holder is a Super Admin ('admin').
 */
export const ROLE_ALLOWED_PAGES: Record<UserRole, ActivePage[]> = {
  patient: ['workspace', 'ai-navigator', 'emergency', 'user-profile', 'help', 'privacy-centre'],
  doctor: ['workspace', 'ai-navigator', 'emergency', 'realtime-exchange', 'user-profile', 'help', 'privacy-centre'],
  chw: ['workspace', 'ai-navigator', 'emergency', 'sync-audit', 'realtime-exchange', 'user-profile', 'help', 'privacy-centre'],
  pharmacist: ['workspace', 'counterfeit-scanner', 'sync-audit', 'realtime-exchange', 'user-profile', 'help', 'privacy-centre'],
  lab: ['workspace', 'sync-audit', 'realtime-exchange', 'user-profile', 'help', 'privacy-centre'],
  government: ['workspace', 'emergency', 'sync-audit', 'realtime-exchange', 'user-profile', 'help', 'privacy-centre'],
  researcher: ['workspace', 'user-profile', 'help', 'privacy-centre'],
  admin: [
    'workspace',
    'ai-navigator',
    'emergency',
    'sync-audit',
    'counterfeit-scanner',
    'realtime-exchange',
    'user-profile',
    'role-onboarding',
    'help',
    'privacy-centre',
  ],
};

export function isPageAllowedForRole(
  page: ActivePage,
  effectiveRole: UserRole,
  authenticatedIsSuperAdmin: boolean
): boolean {
  if (authenticatedIsSuperAdmin) return true;
  const allowed = ROLE_ALLOWED_PAGES[effectiveRole] || ['workspace', 'user-profile', 'help'];
  return allowed.includes(page);
}

/**
 * Tabs allowed inside PharmacyLabView so Pharmacist and Lab roles
 * strictly experience only their own assigned workflows.
 */
export const PHARMACIST_ALLOWED_TABS = [
  'pharmacy',
  'forecasting',
  'expiration',
  'counterfeit',
  'referrals',
] as const;

export const LAB_ALLOWED_TABS = [
  'laboratory',
  'coldchain',
  'benchmarks',
  'referrals',
] as const;

export function canAccessPharmacyLabTab(
  tab: string,
  role: UserRole,
  isSuperAdmin: boolean
): boolean {
  if (isSuperAdmin) return true;
  if (role === 'pharmacist') {
    return (PHARMACIST_ALLOWED_TABS as readonly string[]).includes(tab);
  }
  if (role === 'lab') {
    return (LAB_ALLOWED_TABS as readonly string[]).includes(tab);
  }
  return false;
}

/**
 * Allowed tool quick-action IDs per role on the RoleAccessControlBar.
 */
export const ROLE_ALLOWED_TOOLS: Record<UserRole, string[]> = {
  patient: ['tool-wallet', 'tool-biometric-pay', 'tool-vitals-logger', 'tool-fhir-export', 'tool-consent-gate'],
  doctor: ['tool-soap-copilot', 'tool-rx-pad', 'tool-telehealth', 'tool-radiology-referral'],
  chw: ['tool-gps-screening', 'tool-muac-calc', 'tool-mesh-sync'],
  pharmacist: ['tool-counterfeit-scanner', 'tool-fefo-redistribution', 'tool-stock-pooling'],
  lab: ['tool-specimen-chain', 'tool-assay-bench', 'tool-critical-alert'],
  government: ['tool-ewars-map', 'tool-stockpile-monitor', 'tool-policy-broadcast'],
  researcher: ['tool-data-query', 'tool-irb-token'],
  admin: [
    'tool-role-admin',
    'tool-role-monitor',
    'tool-bias-audit',
    'tool-sovereignty-cert',
    'tool-ethical-killswitch',
  ],
};

export function isToolAllowedForRole(
  toolId: string,
  role: UserRole,
  isSuperAdmin: boolean
): boolean {
  if (isSuperAdmin) return true;
  return (ROLE_ALLOWED_TOOLS[role] || []).includes(toolId);
}
