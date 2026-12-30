import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Shield,
  Lock,
  Mail,
  Building2,
  Globe,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Stethoscope,
  Users,
  Pill,
  Microscope,
  Check,
  FileSpreadsheet,
  Eye,
  EyeOff,
  AlertCircle,
  Fingerprint,
  WifiOff,
  ShieldCheck,
} from 'lucide-react';
import { UserAccount, registerUser } from '../../data/userProfileStore';
import { UserRole, AfricanLanguage } from '../../types';
import { AFRICAN_LANGUAGES, COUNTRIES_CONFIG } from '../../data/mockData';
import { SYSTEM_ROLE_DEFINITIONS } from '../../data/roleDefinitions';
import { useIsMobileOrTablet } from '../../utils/device';
import { checkSupabaseBackendStatus, supabaseSignUp } from '../../lib/supabaseApi';

interface SignUpPanelProps {
  onRegisterSuccess: (newUser: UserAccount, verificationCode?: string) => void;
  onSwitchToLogin: () => void;
  onClose?: () => void;
}

type StepNumber = 1 | 2 | 3;

interface RoleArchetypeOption {
  role: Exclude<UserRole, 'admin'>;
  title: string;
  scopeLabel: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  requiresLicense: boolean;
  requiresFacility: boolean;
  idPlaceholder: string;
  idLabel: string;
}

const ROLE_OPTIONS: RoleArchetypeOption[] = [
  {
    role: 'patient',
    title: 'Patient & Family',
    scopeLabel: 'Personal Vault',
    desc: 'Personal health records, vitals tracking, digital wallet, and referrals.',
    icon: User,
    requiresLicense: false,
    requiresFacility: false,
    idLabel: 'National Health ID (Optional)',
    idPlaceholder: 'e.g. NHI-KE-88210',
  },
  {
    role: 'doctor',
    title: 'Physician / Specialist',
    scopeLabel: 'Clinical Workspace',
    desc: 'Clinical queue, SOAP copilot, telehealth suite, and e-prescription pad.',
    icon: Stethoscope,
    requiresLicense: true,
    requiresFacility: true,
    idLabel: 'Medical License Number',
    idPlaceholder: 'e.g. MED-KE-4091',
  },
  {
    role: 'chw',
    title: 'Community Health Worker',
    scopeLabel: 'Field Operations',
    desc: 'Household GPS screening, MUAC triage, rapid tests, and offline sync.',
    icon: Users,
    requiresLicense: true,
    requiresFacility: true,
    idLabel: 'CHW Field Registration ID',
    idPlaceholder: 'e.g. CHW-NG-2041',
  },
  {
    role: 'pharmacist',
    title: 'Pharmacist & Cold-Chain',
    scopeLabel: 'Pharmacy Supply',
    desc: 'Medicine inventory, demand forecasts, FEFO rotation, and counterfeit scan.',
    icon: Pill,
    requiresLicense: true,
    requiresFacility: true,
    idLabel: 'Pharmacy Practice License',
    idPlaceholder: 'e.g. PHM-GH-5518',
  },
  {
    role: 'lab',
    title: 'Diagnostic Lab Specialist',
    scopeLabel: 'Laboratory Hub',
    desc: 'Specimen intake, cold-chain tracking, and PCR assay benchmarks.',
    icon: Microscope,
    requiresLicense: true,
    requiresFacility: true,
    idLabel: 'Laboratory Accreditation ID',
    idPlaceholder: 'e.g. LAB-ZA-7724',
  },
  {
    role: 'government',
    title: 'National Command',
    scopeLabel: 'Public Health',
    desc: 'Outbreak surveillance, EWARS alerts, bed capacity, and reserves.',
    icon: Building2,
    requiresLicense: true,
    requiresFacility: true,
    idLabel: 'Directorate Service ID',
    idPlaceholder: 'e.g. MOH-RW-1039',
  },
  {
    role: 'researcher',
    title: 'Health Data Researcher',
    scopeLabel: 'Research Lab',
    desc: 'De-identified datasets, privacy query lab, and cohort benchmarks.',
    icon: FileSpreadsheet,
    requiresLicense: true,
    requiresFacility: true,
    idLabel: 'IRB / Institution Clearance ID',
    idPlaceholder: 'e.g. IRB-2026-4412',
  },
];

const GREETINGS: Record<string, string> = {
  sw: 'Karibu kwenye mtandao wa !health',
  ha: 'Barka da zuwa cibiyar !health',
  yo: 'Kaabo si pẹpẹ !health',
  am: 'እንኳን ወደ !health መረብ በደህና መጡ',
  zu: 'Siyakwamukela ku-!health',
  en: 'Welcome to the !health network',
  fr: 'Bienvenue sur le réseau !health',
  pt: 'Bem-vindo à rede !health',
  ln: 'Boyei bolamu na !health',
  rw: 'Murakaza neza kuri !health',
  ar: 'مرحبًا بكم في شبكة !health',
  xh: 'Wamkelekile kwi-!health',
};

const STEPS: { number: StepNumber; label: string; title: string; subtitle: string }[] = [
  {
    number: 1,
    label: 'Role',
    title: 'Choose your workspace role',
    subtitle: 'Each role unlocks only its assigned clinical tools and data views.',
  },
  {
    number: 2,
    label: 'Identity',
    title: 'Your personal and facility details',
    subtitle: 'Complete all required fields to verify your jurisdiction and practice.',
  },
  {
    number: 3,
    label: 'Security',
    title: 'Secure your !health account',
    subtitle: 'Set a strong passkey and choose your workspace preferences.',
  },
];

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SignUpPanel: React.FC<SignUpPanelProps> = ({
  onRegisterSuccess,
  onSwitchToLogin,
  onClose,
}) => {
  const isMobileOrTablet = useIsMobileOrTablet();

  const [currentStep, setCurrentStep] = useState<StepNumber>(1);
  // Track completed steps strictly so nothing can be skipped programmatically either
  const [completedSteps, setCompletedSteps] = useState<Set<StepNumber>>(new Set());

  // Step 1: Starts empty so user must explicitly choose a role
  const [selectedRole, setSelectedRole] = useState<Exclude<UserRole, 'admin'> | null>(null);

  // Step 2: Identity & facility fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('KE');
  const [facility, setFacility] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [language, setLanguage] = useState<AfricanLanguage>('en');

  // Step 3: Security & preferences
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [offlineSyncEnabled, setOfflineSyncEnabled] = useState(true);
  const [biometricEnabled, setBiometricEnabled] = useState(true);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  const selectedOption = useMemo(
    () => ROLE_OPTIONS.find((r) => r.role === selectedRole) || null,
    [selectedRole]
  );

  const selectedRoleDef = selectedRole ? SYSTEM_ROLE_DEFINITIONS[selectedRole] : null;
  const activeStepMeta = STEPS[currentStep - 1];

  const getPasswordStrength = (pwd: string) => {
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
    if (/\d/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
    return score;
  };

  const passwordScore = getPasswordStrength(password);

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setFormError(null);
  };

  // Pure validation functions per step
  const validateStep1 = (): { valid: boolean; errors: Record<string, string> } => {
    const errors: Record<string, string> = {};
    if (!selectedRole) {
      errors.role = 'Please select one healthcare role before continuing.';
    }
    return { valid: Object.keys(errors).length === 0, errors };
  };

  const validateStep2 = (): { valid: boolean; errors: Record<string, string> } => {
    const errors: Record<string, string> = {};
    if (fullName.trim().length < 2) {
      errors.fullName = 'Enter your full legal name (at least 2 characters).';
    }
    if (!email.trim() || !EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!countryCode) {
      errors.countryCode = 'Select your jurisdiction.';
    }
    if (selectedOption?.requiresFacility && facility.trim().length < 2) {
      errors.facility = 'Enter your primary health facility or organization.';
    }
    if (selectedOption?.requiresLicense && licenseNumber.trim().length < 3) {
      errors.licenseNumber = `Enter your ${selectedOption.idLabel.toLowerCase()}.`;
    }
    return { valid: Object.keys(errors).length === 0, errors };
  };

  const validateStep3 = (): { valid: boolean; errors: Record<string, string> } => {
    const errors: Record<string, string> = {};
    if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters long.';
    } else if (passwordScore < 2) {
      errors.password = 'Include letters and numbers (or mixed case) for stronger security.';
    }
    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    return { valid: Object.keys(errors).length === 0, errors };
  };

  const isStep1Complete = Boolean(selectedRole);
  const isStep2Complete =
    fullName.trim().length >= 2 &&
    EMAIL_REGEX.test(email.trim()) &&
    Boolean(countryCode) &&
    (!selectedOption?.requiresFacility || facility.trim().length >= 2) &&
    (!selectedOption?.requiresLicense || licenseNumber.trim().length >= 3);
  const isStep3Complete =
    password.length >= 8 && passwordScore >= 2 && confirmPassword === password;

  const canAdvanceCurrentStep =
    currentStep === 1 ? isStep1Complete : currentStep === 2 ? isStep2Complete : isStep3Complete;

  const handleBack = () => {
    setFormError(null);
    setFieldErrors({});
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as StepNumber);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (currentStep === 1) {
      const check = validateStep1();
      if (!check.valid) {
        setFieldErrors(check.errors);
        setFormError(check.errors.role);
        return;
      }
      setFieldErrors({});
      setCompletedSteps((prev) => new Set(prev).add(1));
      setCurrentStep(2);
      return;
    }

    if (currentStep === 2) {
      // Ensure step 1 was actually completed first
      if (!completedSteps.has(1) || !selectedRole) {
        setCurrentStep(1);
        setFormError('Please select a role first.');
        return;
      }
      const check = validateStep2();
      if (!check.valid) {
        setFieldErrors(check.errors);
        setFormError('Please complete all required fields to continue.');
        return;
      }
      setFieldErrors({});
      setCompletedSteps((prev) => new Set(prev).add(2));
      setCurrentStep(3);
      return;
    }

    // Final submit: re-verify steps 1, 2, and 3 sequentially so nothing can be bypassed
    const s1 = validateStep1();
    if (!s1.valid || !selectedRole) {
      setCurrentStep(1);
      setFieldErrors(s1.errors);
      setFormError('Please select your role before completing registration.');
      return;
    }
    const s2 = validateStep2();
    if (!s2.valid) {
      setCurrentStep(2);
      setFieldErrors(s2.errors);
      setFormError('Please complete all required identity fields.');
      return;
    }
    const s3 = validateStep3();
    if (!s3.valid) {
      setFieldErrors(s3.errors);
      setFormError('Please review your password requirements.');
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    const countryObj =
      COUNTRIES_CONFIG.find((c) => c.code === countryCode) || COUNTRIES_CONFIG[0];

    const resolvedFacility =
      facility.trim() ||
      (selectedRole === 'patient'
        ? `${countryObj.name} Personal Health Vault`
        : `${countryObj.name} District Referral Hub`);

    const sbStatus = await checkSupabaseBackendStatus();
    if (sbStatus.supabaseConfigured) {
      const sbRes = await supabaseSignUp({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        requestedRole: selectedRole,
        countryCode: countryObj.code,
        countryName: countryObj.name,
        healthFacility: resolvedFacility,
        licenseOrId: licenseNumber.trim() || undefined,
      });

      if (!sbRes.ok) {
        setIsSubmitting(false);
        setFormError(sbRes.error || 'Unable to register account. Please review your details.');
        return;
      }

      const enrolledUser: UserAccount = sbRes.user || {
        id: `pending-${Date.now()}`,
        email: email.trim().toLowerCase(),
        fullName: fullName.trim(),
        role: 'patient',
        countryCode: countryObj.code,
        countryName: countryObj.name,
        healthFacility: resolvedFacility,
        nationalHealthIdOrLicense: licenseNumber.trim(),
        joinedDate: new Date().toISOString().split('T')[0],
        emailVerified: !sbRes.requiresEmailVerification,
        settings: {
          offlineFirstMode: offlineSyncEnabled,
          lowBandwidthOptimization: false,
          biometricGateRequired: isMobileOrTablet ? biometricEnabled : false,
          soundAlertsEnabled: true,
          highContrastMode: false,
          autoSyncWhenOnline: true,
          telemedicinePushNotifications: true,
          defaultLanguage: language,
        },
        gamification: {
          level: 1,
          levelTitle: 'Clinical Member',
          currentXp: 0,
          nextLevelXp: 500,
          dailyStreak: 0,
          screeningsCompleted: 0,
          triageReviewsCount: 0,
          syncsPushed: 0,
          badges: [],
        },
        savedPatientIds: [],
        pinnedDiseaseAlerts: [],
        createdNotes: [],
      };

      setCompletedSteps((prev) => new Set(prev).add(3));
      setShowCelebration(true);
      setTimeout(() => {
        onRegisterSuccess(enrolledUser);
        onClose?.();
      }, 1050);
      return;
    }

    const result = registerUser({
      fullName: fullName.trim(),
      email: email.trim(),
      password,
      role: selectedRole,
      countryCode: countryObj.code,
      countryName: countryObj.name,
      healthFacility: resolvedFacility,
      nationalHealthIdOrLicense: licenseNumber.trim() || undefined,
      language,
      offlineFirstMode: offlineSyncEnabled,
    });

    if (!result.success || !result.user) {
      setIsSubmitting(false);
      setFormError(result.error || 'Unable to register account. Please review your details.');
      return;
    }

    const createdUser: UserAccount = {
      ...result.user,
      settings: {
        ...result.user.settings,
        biometricGateRequired: isMobileOrTablet ? biometricEnabled : false,
      },
    };

    setCompletedSteps((prev) => new Set(prev).add(3));
    setShowCelebration(true);
    setTimeout(() => {
      onRegisterSuccess(createdUser, result.verificationCode);
      onClose?.();
    }, 1050);
  };

  return (
    <div className="relative w-full overflow-hidden rounded-[28px] bg-[#071625] text-white shadow-[0_40px_100px_-30px_rgba(0,0,0,0.85)] grid grid-cols-1 lg:grid-cols-12 items-stretch">
      {/* LEFT COLUMN: Calm Clinical Identity Stage */}
      <aside className="lg:col-span-5 relative overflow-hidden bg-[#061320] p-7 sm:p-9 lg:p-10 flex flex-col justify-between gap-8">
        {/* Ambient radial light */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              'radial-gradient(60% 45% at 15% 15%, rgba(0,168,143,0.18), transparent 70%), radial-gradient(50% 40% at 90% 90%, rgba(14,165,233,0.10), transparent 70%)',
          }}
        />

        <div className="relative z-10 space-y-7">
          {/* Minimal Wordmark (no icon next to !health) */}
          <div className="flex items-center justify-between">
            <span className="font-['Manrope'] font-bold text-xl text-white tracking-tight whitespace-nowrap shrink-0">
              <span className="text-[#00A88F]">!</span>health
            </span>
            <span className="text-xs font-medium text-teal-300/80 whitespace-nowrap shrink-0">
              Enrollment
            </span>
          </div>

          {/* Headline */}
          <div className="space-y-2.5">
            <h1 className="font-['Manrope'] text-2xl sm:text-[1.75rem] font-bold tracking-tight text-white leading-[1.2] [text-wrap:balance]">
              Role-isolated clinical identity from day one
            </h1>
            <p className="text-[13px] text-slate-400 leading-relaxed max-w-sm">
              Every account is scoped strictly to its assigned workspace. Only Super Admin accounts hold full platform oversight.
            </p>
          </div>

          {/* Subtle DNA Helix Visual */}
          <div className="rounded-2xl bg-[#040E18] px-5 py-4 overflow-hidden">
            <svg
              className="w-full h-24"
              viewBox="0 0 320 80"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="signupHelixA" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#00A88F" stopOpacity="0.2" />
                  <stop offset="50%" stopColor="#2DD4BF" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.3" />
                </linearGradient>
                <linearGradient id="signupHelixB" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.25" />
                  <stop offset="50%" stopColor="#00A88F" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0.2" />
                </linearGradient>
              </defs>

              {[24, 54, 84, 114, 144, 174, 204, 234, 264, 294].map((x, i) => {
                const phase = i * 0.65;
                const y1 = 40 + Math.sin(phase) * 20;
                const y2 = 40 - Math.sin(phase) * 20;
                return (
                  <g key={x}>
                    <line
                      x1={x}
                      y1={y1}
                      x2={x}
                      y2={y2}
                      stroke="rgba(148,163,184,0.18)"
                      strokeWidth="1"
                    />
                    <motion.circle
                      cx={x}
                      cy={y1}
                      r="2.4"
                      fill="#2DD4BF"
                      animate={{ opacity: [0.45, 1, 0.45] }}
                      transition={{
                        duration: 3.2,
                        delay: i * 0.18,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    />
                    <motion.circle
                      cx={x}
                      cy={y2}
                      r="2"
                      fill="#38BDF8"
                      animate={{ opacity: [0.85, 0.35, 0.85] }}
                      transition={{
                        duration: 3.2,
                        delay: i * 0.18,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    />
                  </g>
                );
              })}

              <path
                d="M 10 40 Q 50 14, 90 40 T 170 40 T 250 40 T 310 40"
                stroke="url(#signupHelixA)"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M 10 40 Q 50 66, 90 40 T 170 40 T 250 40 T 310 40"
                stroke="url(#signupHelixB)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2">
              <span className="text-slate-300 font-medium">FHIR R4 compatible identity</span>
              <span className="font-mono tabular-nums text-teal-400">Encrypted</span>
            </div>
          </div>

          {/* Dynamic Assigned Workspace Preview */}
          <AnimatePresence mode="wait">
            {selectedRoleDef && selectedOption ? (
              <motion.div
                key={selectedOption.role}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className="rounded-2xl bg-[#0B2034] p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-white">{selectedOption.title}</span>
                  <span className="text-teal-300 text-[11px]">{selectedOption.scopeLabel}</span>
                </div>
                <p className="text-xs text-slate-300/90 leading-relaxed">
                  {selectedRoleDef.definition}
                </p>
                <ul className="space-y-1.5 pt-1">
                  {selectedRoleDef.allowedFeatures.slice(0, 3).map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-[11px] text-slate-300">
                      <Check className="w-3.5 h-3.5 text-[#00A88F] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ) : (
              <motion.div
                key="empty-role-preview"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="rounded-2xl bg-[#0B2034]/70 p-5 space-y-2"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
                  <ShieldCheck className="w-4 h-4 text-[#00A88F]" />
                  <span>Assigned feature preview</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Select a role on the right to preview the exact workspace and permissions included with your account.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Subtle Localized Greeting */}
          <div className="space-y-1 text-xs">
            <div className="flex items-center gap-1.5 text-slate-400">
              <Globe className="w-3.5 h-3.5 text-[#00A88F]" />
              <span>Workspace language</span>
            </div>
            <p className="text-sm font-medium text-slate-100">
              {GREETINGS[language] || GREETINGS.en}
            </p>
          </div>
        </div>

        {/* Footer switch to Sign In */}
        <div className="relative z-10 flex items-center justify-between gap-4 pt-5 bg-transparent">
          <span className="text-xs text-slate-400">Already have an account?</span>
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0E263B] hover:bg-[#14344F] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Sign in</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#00A88F]" />
          </button>
        </div>
      </aside>

      {/* RIGHT COLUMN: Multi-Step Registration Form */}
      <section className="lg:col-span-7 bg-[#0A1E30] p-7 sm:p-10 lg:p-11 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          {/* Non-Clickable Sequential Progress Stepper */}
          <div className="space-y-4">
            <ol
              aria-label="Registration progress"
              className="grid grid-cols-3 gap-3 select-none pointer-events-none"
            >
              {STEPS.map((step) => {
                const isActive = currentStep === step.number;
                const isDone = completedSteps.has(step.number) && currentStep > step.number;
                return (
                  <li
                    key={step.number}
                    aria-current={isActive ? 'step' : undefined}
                    className="space-y-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold tabular-nums shrink-0 transition-colors duration-200 ${
                          isDone
                            ? 'bg-[#00A88F]/20 text-teal-300'
                            : isActive
                            ? 'bg-[#00A88F] text-white shadow-[0_8px_20px_-6px_rgba(0,168,143,0.65)]'
                            : 'bg-[#0F2A42] text-slate-500'
                        }`}
                      >
                        {isDone ? <Check className="w-3.5 h-3.5" /> : step.number}
                      </div>
                      <span
                        className={`text-xs font-medium truncate transition-colors ${
                          isActive
                            ? 'text-white'
                            : isDone
                            ? 'text-teal-300'
                            : 'text-slate-500'
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                    <div className="h-1 w-full rounded-full bg-[#0F2A42] overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-[#00A88F] origin-left"
                        initial={false}
                        animate={{
                          scaleX: isDone ? 1 : isActive ? 0.5 : 0,
                        }}
                        transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>

            {/* Step Title */}
            <div className="pt-1 space-y-1">
              <div className="flex items-center gap-2 text-xs text-slate-400 tabular-nums">
                <span className="text-teal-300 font-medium">Step {currentStep} of 3</span>
                <span aria-hidden="true">·</span>
                <span>Complete to proceed</span>
              </div>
              <h2 className="font-['Manrope'] text-xl sm:text-2xl font-bold text-white tracking-tight">
                {activeStepMeta.title}
              </h2>
              <p className="text-[13px] text-slate-400 leading-relaxed">
                {activeStepMeta.subtitle}
              </p>
            </div>
          </div>

          {/* Completion Confirmation State */}
          {showCelebration ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
              className="py-14 flex flex-col items-center justify-center text-center space-y-4"
            >
              <div className="w-16 h-16 rounded-2xl bg-[#00A88F]/20 text-teal-300 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-['Manrope'] text-xl font-bold text-white">
                  Account created
                </h3>
                <p className="text-xs text-slate-300 max-w-sm leading-relaxed">
                  Proceeding to email verification for your{' '}
                  <span className="text-teal-300 font-medium">{selectedOption?.title}</span>{' '}
                  workspace.
                </p>
              </div>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {/* Inline Error Banner */}
              <AnimatePresence>
                {formError && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    role="alert"
                    className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-rose-500/12 text-rose-200 text-xs leading-relaxed"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence mode="wait">
                {/* STEP 1: ROLE SELECTION */}
                {currentStep === 1 && (
                  <motion.div
                    key="step-1"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                    className="space-y-4"
                  >
                    <div
                      role="radiogroup"
                      aria-label="Healthcare workspace role"
                      className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                    >
                      {ROLE_OPTIONS.map((arch) => {
                        const Icon = arch.icon;
                        const isSelected = selectedRole === arch.role;
                        return (
                          <button
                            key={arch.role}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() => {
                              setSelectedRole(arch.role);
                              clearFieldError('role');
                            }}
                            className={`text-left p-4 rounded-2xl transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A88F] ${
                              isSelected
                                ? 'bg-[#0D333B] ring-1 ring-[#00A88F] shadow-[0_10px_26px_-14px_rgba(0,168,143,0.65)]'
                                : 'bg-[#0E263B] hover:bg-[#13324D]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                    isSelected
                                      ? 'bg-[#00A88F] text-white'
                                      : 'bg-[#091B2C] text-teal-300'
                                  }`}
                                >
                                  <Icon className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[13px] font-semibold text-white truncate">
                                    {arch.title}
                                  </div>
                                  <div className="text-[11px] text-teal-300/80">
                                    {arch.scopeLabel}
                                  </div>
                                </div>
                              </div>
                              {isSelected && (
                                <CheckCircle2 className="w-4 h-4 text-[#00A88F] shrink-0 mt-0.5" />
                              )}
                            </div>
                            <p className="text-[12px] text-slate-400 leading-snug">
                              {arch.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    <p className="text-[11px] text-slate-400 flex items-center gap-2">
                      <Shield className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        Super Admin accounts cannot self-register and are provisioned exclusively by an existing Super Admin.
                      </span>
                    </p>
                  </motion.div>
                )}

                {/* STEP 2: IDENTITY & FACILITY */}
                {currentStep === 2 && (
                  <motion.div
                    key="step-2"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                    className="space-y-4"
                  >
                    <div className="space-y-1.5">
                      <label
                        htmlFor="signup-fullname"
                        className="text-xs font-medium text-slate-200 flex items-center justify-between"
                      >
                        <span>Full legal name *</span>
                      </label>
                      <input
                        id="signup-fullname"
                        type="text"
                        autoComplete="name"
                        placeholder="e.g. Dr. Amina Bello"
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          clearFieldError('fullName');
                        }}
                        className={`w-full px-4 py-3 rounded-xl bg-[#0E263B] text-[13px] text-white placeholder-slate-500 transition focus:outline-none focus:ring-2 ${
                          fieldErrors.fullName
                            ? 'ring-1 ring-rose-500/80 focus:ring-rose-500/60'
                            : 'focus:ring-[#00A88F]/60'
                        }`}
                      />
                      {fieldErrors.fullName && (
                        <p className="text-[11px] text-rose-400">{fieldErrors.fullName}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="signup-email"
                          className="text-xs font-medium text-slate-200 flex items-center gap-1.5"
                        >
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          <span>Email address *</span>
                        </label>
                        <input
                          id="signup-email"
                          type="email"
                          autoComplete="email"
                          placeholder="name@hospital.org"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            clearFieldError('email');
                          }}
                          className={`w-full px-4 py-3 rounded-xl bg-[#0E263B] text-[13px] text-white placeholder-slate-500 transition focus:outline-none focus:ring-2 ${
                            fieldErrors.email
                              ? 'ring-1 ring-rose-500/80 focus:ring-rose-500/60'
                              : 'focus:ring-[#00A88F]/60'
                          }`}
                        />
                        {fieldErrors.email && (
                          <p className="text-[11px] text-rose-400">{fieldErrors.email}</p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="signup-country"
                          className="text-xs font-medium text-slate-200 block"
                        >
                          Country / Jurisdiction *
                        </label>
                        <select
                          id="signup-country"
                          value={countryCode}
                          onChange={(e) => {
                            setCountryCode(e.target.value);
                            clearFieldError('countryCode');
                          }}
                          className="w-full px-4 py-3 rounded-xl bg-[#0E263B] text-[13px] text-white focus:outline-none focus:ring-2 focus:ring-[#00A88F]/60 cursor-pointer"
                        >
                          {COUNTRIES_CONFIG.map((c) => (
                            <option key={c.code} value={c.code} className="bg-[#071625] text-white">
                              {c.flag} {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="signup-facility"
                          className="text-xs font-medium text-slate-200 block"
                        >
                          {selectedOption?.role === 'patient'
                            ? 'Primary clinic or city (Optional)'
                            : 'Primary facility / organization *'}
                        </label>
                        <input
                          id="signup-facility"
                          type="text"
                          placeholder={
                            selectedOption?.role === 'patient'
                              ? 'e.g. Nairobi Central Clinic'
                              : 'e.g. Lagos University Hospital'
                          }
                          value={facility}
                          onChange={(e) => {
                            setFacility(e.target.value);
                            clearFieldError('facility');
                          }}
                          className={`w-full px-4 py-3 rounded-xl bg-[#0E263B] text-[13px] text-white placeholder-slate-500 transition focus:outline-none focus:ring-2 ${
                            fieldErrors.facility
                              ? 'ring-1 ring-rose-500/80 focus:ring-rose-500/60'
                              : 'focus:ring-[#00A88F]/60'
                          }`}
                        />
                        {fieldErrors.facility && (
                          <p className="text-[11px] text-rose-400">{fieldErrors.facility}</p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="signup-license"
                          className="text-xs font-medium text-slate-200 block"
                        >
                          {selectedOption?.idLabel || 'Credential ID'}
                          {selectedOption?.requiresLicense ? ' *' : ''}
                        </label>
                        <input
                          id="signup-license"
                          type="text"
                          placeholder={selectedOption?.idPlaceholder || 'e.g. ID-2026-001'}
                          value={licenseNumber}
                          onChange={(e) => {
                            setLicenseNumber(e.target.value);
                            clearFieldError('licenseNumber');
                          }}
                          className={`w-full px-4 py-3 rounded-xl bg-[#0E263B] text-[13px] text-white placeholder-slate-500 font-mono transition focus:outline-none focus:ring-2 ${
                            fieldErrors.licenseNumber
                              ? 'ring-1 ring-rose-500/80 focus:ring-rose-500/60'
                              : 'focus:ring-[#00A88F]/60'
                          }`}
                        />
                        {fieldErrors.licenseNumber && (
                          <p className="text-[11px] text-rose-400">{fieldErrors.licenseNumber}</p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="signup-language"
                        className="text-xs font-medium text-slate-200 block"
                      >
                        Preferred consultation language
                      </label>
                      <select
                        id="signup-language"
                        value={language}
                        onChange={(e) => setLanguage(e.target.value as AfricanLanguage)}
                        className="w-full px-4 py-3 rounded-xl bg-[#0E263B] text-[13px] text-white focus:outline-none focus:ring-2 focus:ring-[#00A88F]/60 cursor-pointer"
                      >
                        {AFRICAN_LANGUAGES.map((l) => (
                          <option key={l.code} value={l.code} className="bg-[#071625] text-white">
                            {l.name} ({l.nativeName}) · {l.region}
                          </option>
                        ))}
                      </select>
                    </div>
                  </motion.div>
                )}

                {/* STEP 3: SECURITY & PREFERENCES */}
                {currentStep === 3 && (
                  <motion.div
                    key="step-3"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                    className="space-y-4"
                  >
                    {/* Summary strip of locked prior choices */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 bg-[#0E263B]/70 px-4 py-2.5 rounded-xl">
                      <span className="text-white font-medium">{fullName.trim()}</span>
                      <span aria-hidden="true" className="text-slate-500">·</span>
                      <span className="text-teal-300">{selectedOption?.title}</span>
                      <span aria-hidden="true" className="text-slate-500">·</span>
                      <span className="text-slate-400 truncate">{email.trim()}</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="signup-password"
                          className="text-xs font-medium text-slate-200 block"
                        >
                          Password *
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                          <input
                            id="signup-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            placeholder="Minimum 8 characters"
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              clearFieldError('password');
                            }}
                            className={`w-full pl-10 pr-10 py-3 rounded-xl bg-[#0E263B] text-[13px] text-white placeholder-slate-500 transition focus:outline-none focus:ring-2 ${
                              fieldErrors.password
                                ? 'ring-1 ring-rose-500/80 focus:ring-rose-500/60'
                                : 'focus:ring-[#00A88F]/60'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            className="absolute right-3 top-3 text-slate-400 hover:text-white cursor-pointer"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {fieldErrors.password && (
                          <p className="text-[11px] text-rose-400">{fieldErrors.password}</p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="signup-confirm-password"
                          className="text-xs font-medium text-slate-200 block"
                        >
                          Confirm password *
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                          <input
                            id="signup-confirm-password"
                            type={showConfirmPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            placeholder="Re-enter password"
                            value={confirmPassword}
                            onChange={(e) => {
                              setConfirmPassword(e.target.value);
                              clearFieldError('confirmPassword');
                            }}
                            className={`w-full pl-10 pr-10 py-3 rounded-xl bg-[#0E263B] text-[13px] text-white placeholder-slate-500 transition focus:outline-none focus:ring-2 ${
                              fieldErrors.confirmPassword
                                ? 'ring-1 ring-rose-500/80 focus:ring-rose-500/60'
                                : 'focus:ring-[#00A88F]/60'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword((v) => !v)}
                            className="absolute right-3 top-3 text-slate-400 hover:text-white cursor-pointer"
                            aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                        {fieldErrors.confirmPassword && (
                          <p className="text-[11px] text-rose-400">{fieldErrors.confirmPassword}</p>
                        )}
                      </div>
                    </div>

                    {/* Clean Password Strength Indicator */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Password strength</span>
                        <span
                          className={`font-medium ${
                            passwordScore >= 4
                              ? 'text-teal-300'
                              : passwordScore >= 2
                              ? 'text-amber-300'
                              : password.length > 0
                              ? 'text-rose-400'
                              : 'text-slate-500'
                          }`}
                        >
                          {password.length === 0
                            ? 'Not entered'
                            : passwordScore >= 4
                            ? 'Strong'
                            : passwordScore >= 2
                            ? 'Good'
                            : 'Weak'}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 h-1.5">
                        {[1, 2, 3, 4].map((level) => (
                          <div
                            key={level}
                            className={`rounded-full transition-colors duration-200 ${
                              passwordScore >= level
                                ? passwordScore >= 4
                                  ? 'bg-[#00A88F]'
                                  : passwordScore >= 2
                                  ? 'bg-amber-400'
                                  : 'bg-rose-400'
                                : 'bg-[#0F2A42]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Workspace Preferences */}
                    <div className="space-y-2.5 pt-1">
                      <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#0E263B] hover:bg-[#12304A] cursor-pointer transition-colors">
                        <input
                          type="checkbox"
                          checked={offlineSyncEnabled}
                          onChange={(e) => setOfflineSyncEnabled(e.target.checked)}
                          className="mt-0.5 rounded accent-[#00A88F] cursor-pointer"
                        />
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 text-xs font-medium text-white">
                            <WifiOff className="w-3.5 h-3.5 text-[#00A88F]" />
                            <span>Enable offline-first workspace caching</span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-snug">
                            Keep assigned records encrypted locally and sync automatically when reconnected.
                          </p>
                        </div>
                      </label>

                      {isMobileOrTablet && (
                        <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#0E263B] hover:bg-[#12304A] cursor-pointer transition-colors">
                          <input
                            type="checkbox"
                            checked={biometricEnabled}
                            onChange={(e) => setBiometricEnabled(e.target.checked)}
                            className="mt-0.5 rounded accent-[#00A88F] cursor-pointer"
                          />
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-white">
                              <Fingerprint className="w-3.5 h-3.5 text-[#00A88F]" />
                              <span>Enable mobile biometric unlock</span>
                            </div>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Allow Touch ID or Face ID sign-in on this mobile or tablet device.
                            </p>
                          </div>
                        </label>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Step Action Controls */}
              <div className="flex items-center justify-between gap-3 pt-4">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0E263B] hover:bg-[#14344F] text-slate-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                ) : (
                  <div />
                )}

                <button
                  type="submit"
                  disabled={isSubmitting || !canAdvanceCurrentStep}
                  className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                    isSubmitting || !canAdvanceCurrentStep
                      ? 'bg-[#12304A] text-slate-400 cursor-not-allowed'
                      : 'bg-[#00A88F] hover:bg-[#00947e] text-white shadow-[0_12px_28px_-10px_rgba(0,168,143,0.75)] cursor-pointer active:scale-[0.99]'
                  }`}
                >
                  {currentStep < 3 ? (
                    <>
                      <span>Continue</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isSubmitting ? 'Creating account...' : 'Create account'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Minimal Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-2">
          <span>Regional Health Data Sovereignty</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span>Email verification required before first sign-in</span>
        </div>
      </section>
    </div>
  );
};
