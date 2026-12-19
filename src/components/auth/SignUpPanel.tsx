import React, { useState } from 'react';
import {
  User,
  Shield,
  Lock,
  Mail,
  Building2,
  Globe,
  Compass,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Stethoscope,
  Users,
  Eye,
  Pill,
  Microscope,
  Award,
  Check,
  Zap,
  Radio,
  FileCheck2,
  Flame,
  FileSpreadsheet,
  Share2,
} from 'lucide-react';
import { UserAccount, registerUser } from '../../data/userProfileStore';
import { UserRole, AfricanLanguage } from '../../types';
import { AFRICAN_LANGUAGES, COUNTRIES_CONFIG } from '../../data/mockData';

interface SignUpPanelProps {
  onRegisterSuccess: (newUser: UserAccount, verificationCode?: string) => void;
  onSwitchToLogin: () => void;
  onClose?: () => void;
}

const ROLE_ARCHETYPES: {
  role: UserRole;
  title: string;
  badge: string;
  desc: string;
  icon: React.ReactNode;
  color: string;
}[] = [
  {
    role: 'patient',
    title: 'Patient & Family Member',
    badge: 'Sovereign Health Vault',
    desc: 'Personal health metrics, digital wallet, biometric payment authorization & AI navigation',
    icon: <User className="w-5 h-5" />,
    color: 'rose',
  },
  {
    role: 'doctor',
    title: 'Physician / Specialist',
    badge: 'Clinical Clearance L3',
    desc: 'Telemedicine consultations, clinical queue, auto-SOAP notes & e-prescription pad',
    icon: <Stethoscope className="w-5 h-5" />,
    color: 'emerald',
  },
  {
    role: 'chw',
    title: 'Community Health Worker',
    badge: 'Field Offline Certified',
    desc: 'Household screening with GPS, MUAC malnutrition triage & offline mesh sync',
    icon: <Users className="w-5 h-5" />,
    color: 'teal',
  },
  {
    role: 'pharmacist',
    title: 'Pharmacist & Cold-Chain',
    badge: 'Supply Chain Sovereign',
    desc: 'Medicine shortage tracking, 2D barcode counterfeit check & FEFO shelf-life pooling',
    icon: <Pill className="w-5 h-5" />,
    color: 'amber',
  },
  {
    role: 'lab',
    title: 'Diagnostic Lab Specialist',
    badge: 'Accession Protocol V2',
    desc: 'Specimen chain of custody, QR barcode intake & multi-assay PCR benchmarks',
    icon: <Microscope className="w-5 h-5" />,
    color: 'cyan',
  },
  {
    role: 'government',
    title: 'National Command & Surveillance',
    badge: 'National Command Access',
    desc: 'Real-time epidemic outbreak heatmaps (Malaria/Cholera/Mpox) & hospital bed tracking',
    icon: <Building2 className="w-5 h-5" />,
    color: 'blue',
  },
  {
    role: 'admin',
    title: 'Super Admin & AI Ethics',
    badge: 'Full System Sovereign L5',
    desc: 'Full management control over all platform roles, real-time data access & algorithmic fairness',
    icon: <Shield className="w-5 h-5" />,
    color: 'purple',
  },
  {
    role: 'researcher',
    title: 'Health Data Lab Researcher',
    badge: 'Health Data Scientist',
    desc: 'De-identified longitudinal datasets with k-Anonymity & differential privacy modeling',
    icon: <FileSpreadsheet className="w-5 h-5" />,
    color: 'purple',
  },
];

const GREETINGS: Record<string, string> = {
  sw: 'Karibu kwenye Mtandao wa !Health!',
  ha: 'Barka da zuwa Cibiyar !Health!',
  yo: 'Kaabo si Platform !Health!',
  am: 'እንኳን ወደ !Health መረብ በደህና መጡ!',
  zu: 'Siyakwamukela ku-!Health!',
  en: 'Welcome to the !Health Network!',
  fr: 'Bienvenue sur le Réseau !Health !',
  pt: 'Bem-vindo à Rede !Health!',
  ln: 'Boyei bolamu na !Health!',
  rw: 'Murakaza neza kuri !Health!',
  ar: 'مرحبًا بكم في شبكة !Health!',
  xh: 'Wamkelekile kwi-!Health!',
};

export const SignUpPanel: React.FC<SignUpPanelProps> = ({
  onRegisterSuccess,
  onSwitchToLogin,
  onClose,
}) => {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Form Fields
  const [selectedRole, setSelectedRole] = useState<UserRole>('doctor');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [countryCode, setCountryCode] = useState('KE');
  const [facility, setFacility] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [language, setLanguage] = useState<AfricanLanguage>('en');
  const [offlineSyncEnabled, setOfflineSyncEnabled] = useState(true);
  const [biometricEnabled, setBiometricEnabled] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Dynamic Password Strength Meter
  const getPasswordStrength = (pwd: string) => {
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
    if (/\d/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
    return score; // 0 - 4
  };

  const passwordScore = getPasswordStrength(password);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (currentStep === 2) {
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setFormError('Please enter a valid professional email address.');
        return;
      }
      if (password.length < 8) {
        setFormError('Password must be at least 8 characters long.');
        return;
      }
    }

    if (currentStep < 3) {
      setCurrentStep((prev) => (prev + 1) as 1 | 2 | 3);
      return;
    }

    setIsSubmitting(true);

    const countryObj =
      COUNTRIES_CONFIG.find((c) => c.code === countryCode) || COUNTRIES_CONFIG[0];

    const result = registerUser({
      fullName: fullName.trim() || 'Health Practitioner',
      email: email.trim(),
      password,
      role: selectedRole,
      countryCode: countryObj.code,
      countryName: countryObj.name,
      healthFacility: facility.trim() || `${countryObj.name} District Referral Hub`,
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
        biometricGateRequired: biometricEnabled,
      },
    };

    setShowCelebration(true);
    setTimeout(() => {
      onRegisterSuccess(createdUser, result.verificationCode);
      onClose?.();
    }, 1200);
  };

  const selectedArchetype = ROLE_ARCHETYPES.find((r) => r.role === selectedRole);

  return (
    <div className="relative w-full overflow-hidden rounded-3xl bg-white text-slate-900 shadow-2xl border border-slate-200 flex flex-col lg:flex-row transition-all duration-300">
      {/* Background Soft Pearl & Luminous Mint Accents */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-50">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-100/60 rounded-full blur-3xl -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-teal-50/70 rounded-full blur-3xl -ml-20 -mb-20" />
      </div>

      {/* LEFT COLUMN: Clean Clinical Motion Graphics & Double-Helix DNA Canvas */}
      <div className="w-full lg:w-5/12 bg-gradient-to-b from-slate-50 via-teal-50/20 to-white p-6 lg:p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-200/80 relative z-10">
        <div>
          {/* Header Brand */}
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#00A88F] to-emerald-600 flex items-center justify-center text-white shadow-lg shadow-teal-500/20">
              <Compass className="w-5 h-5 text-teal-200" />
            </div>
            <div>
              <span className="font-['Manrope'] font-extrabold text-base tracking-tight text-[#071A2B] block">
                AFRICA<span className="text-[#00A88F]">·AI</span> REGISTRATION
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                Universal Sovereign Health Identity
              </span>
            </div>
          </div>

          {/* MOTION GRAPHIC: Dynamic Sinusoidal DNA Double-Helix Visualization */}
          <div className="p-4 rounded-2xl bg-white/80 border border-slate-200/90 shadow-sm mb-6 relative overflow-hidden">
            <div className="flex items-center justify-between text-xs mb-3">
              <span className="font-bold text-[#071A2B] flex items-center gap-1.5 font-['Manrope']">
                <FileCheck2 className="w-4 h-4 text-[#00A88F]" />
                BIOLOGICAL IDENTITY LEDGER
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                FHIR Compliant
              </span>
            </div>

            {/* Continuous SVG DNA Helix Strand Animation */}
            <div className="h-28 w-full relative flex items-center justify-center">
              <svg className="w-full h-full" viewBox="0 0 320 80">
                <defs>
                  <linearGradient id="dnaGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#00A88F" />
                    <stop offset="50%" stopColor="#10B981" />
                    <stop offset="100%" stopColor="#06B6D4" />
                  </linearGradient>
                  <linearGradient id="dnaGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#06B6D4" />
                    <stop offset="50%" stopColor="#D7A928" />
                    <stop offset="100%" stopColor="#00A88F" />
                  </linearGradient>
                </defs>

                {/* Nucleotide Rung Connectors */}
                {[20, 50, 80, 110, 140, 170, 200, 230, 260, 290].map((x, i) => {
                  const phase = (i * 0.6) % (Math.PI * 2);
                  const y1 = 40 + Math.sin(phase) * 22;
                  const y2 = 40 - Math.sin(phase) * 22;
                  return (
                    <g key={x} className="animate-pulse" style={{ animationDelay: `${i * 150}ms` }}>
                      <line
                        x1={x}
                        y1={y1}
                        x2={x}
                        y2={y2}
                        stroke="#CBD5E1"
                        strokeWidth="1.5"
                        strokeDasharray="2 2"
                      />
                      <circle cx={x} cy={y1} r="3" fill="#00A88F" />
                      <circle cx={x} cy={y2} r="3" fill="#D7A928" />
                    </g>
                  );
                })}

                {/* Strand 1 (Upper Sine wave) */}
                <path
                  d="M 10 40 Q 50 12, 90 40 T 170 40 T 250 40 T 310 40"
                  fill="none"
                  stroke="url(#dnaGrad1)"
                  strokeWidth="2.5"
                  className="animate-float-gentle"
                />

                {/* Strand 2 (Lower Inverted Sine wave) */}
                <path
                  d="M 10 40 Q 50 68, 90 40 T 170 40 T 250 40 T 310 40"
                  fill="none"
                  stroke="url(#dnaGrad2)"
                  strokeWidth="2.5"
                  className="animate-float-gentle"
                  style={{ animationDelay: '1.5s' }}
                />
              </svg>
            </div>

            <p className="text-[11px] text-slate-500 text-center font-medium mt-1">
              Decentralized Patient & Clinician Sovereignty
            </p>
          </div>

          {/* Dynamic Language Greeting Card */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-500/10 via-emerald-500/10 to-teal-500/5 border border-teal-200/80 mb-6">
            <div className="flex items-center gap-2 mb-1">
              <Globe className="w-4 h-4 text-[#00A88F]" />
              <span className="text-xs font-bold text-teal-900 font-['Manrope']">
                Localized African Dialect Layer
              </span>
            </div>
            <p className="text-sm font-extrabold text-[#071A2B] italic">
              "{GREETINGS[language] || GREETINGS.en}"
            </p>
            <p className="text-[10px] text-slate-500 mt-1">
              Native voice-to-text, clinical symptom translations & offline dialect cache
            </p>
          </div>

          {/* Gamification Welcome XP Preview */}
          <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-200 shadow-xs">
            <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
              <Flame className="w-5 h-5 fill-amber-500 text-amber-600 animate-bounce" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">
                +150 Sovereign XP & Level 1 Pioneer Badge
              </p>
              <p className="text-[10px] text-slate-500">
                Immediately granted upon sovereign credential validation
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Switch to Login Link */}
        <div className="pt-6 border-t border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-[11px] text-slate-500">Already registered?</p>
            <span className="text-xs font-bold text-[#071A2B]">Access Terminal</span>
          </div>
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-[#071A2B] hover:text-white border border-slate-300 text-slate-800 text-xs font-bold transition group cursor-pointer"
          >
            <span>Sign In</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
          </button>
        </div>
      </div>

      {/* RIGHT COLUMN: Multi-Step Interactive Form */}
      <div className="w-full lg:w-7/12 p-6 lg:p-8 flex flex-col justify-between relative z-10 bg-white">
        <div>
          {/* Multi-Step Visual Progress Stepper */}
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
            <div>
              <span className="text-[11px] font-bold text-[#00A88F] uppercase tracking-wider font-mono">
                Step {currentStep} of 3
              </span>
              <h2 className="text-lg font-extrabold font-['Manrope'] text-[#071A2B]">
                {currentStep === 1 && 'Select Your Healthcare Role'}
                {currentStep === 2 && 'Personal & Clinical Facility Identity'}
                {currentStep === 3 && 'Security Gate & Offline Synchronization'}
              </h2>
            </div>

            {/* Stepper Rings */}
            <div className="flex items-center gap-1.5">
              {[1, 2, 3].map((step) => (
                <div
                  key={step}
                  onClick={() => setCurrentStep(step as 1 | 2 | 3)}
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition cursor-pointer ${
                    currentStep === step
                      ? 'bg-[#00A88F] text-white shadow-md shadow-teal-500/20'
                      : currentStep > step
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {currentStep > step ? <Check className="w-3.5 h-3.5" /> : step}
                </div>
              ))}
            </div>
          </div>

          {/* CELEBRATION MODAL OVERLAY */}
          {showCelebration && (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-4 animate-in fade-in zoom-in-95 duration-300">
              <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-emerald-400 to-[#00A88F] flex items-center justify-center text-white shadow-xl shadow-teal-500/30 animate-bounce">
                <Award className="w-10 h-10" />
              </div>

              <div>
                <h3 className="text-xl font-extrabold text-[#071A2B] font-['Manrope']">
                  Welcome to !Health!
                </h3>
                <p className="text-xs text-emerald-700 font-semibold mt-1">
                  Account Enrolled · Verification Code Dispatched
                </p>
                <p className="text-xs text-slate-600 mt-2 max-w-sm">
                  Proceeding to email verification for your {selectedArchetype?.title} workspace...
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs font-mono text-slate-500 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
                <Shield className="w-4 h-4 text-[#00A88F]" />
                <span>Identity confirmation required before first sign-in</span>
              </div>
            </div>
          )}

          {!showCelebration && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {formError}
                </div>
              )}
              {/* STEP 1: Clinical Role Archetypes */}
              {currentStep === 1 && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600 font-medium">
                    Choose the role that best matches your practice or health access needs:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                    {ROLE_ARCHETYPES.map((arch) => {
                      const isSelected = selectedRole === arch.role;
                      return (
                        <div
                          key={arch.role}
                          onClick={() => setSelectedRole(arch.role)}
                          className={`p-3 rounded-2xl border-2 transition-all cursor-pointer relative group flex flex-col justify-between ${
                            isSelected
                              ? 'border-[#00A88F] bg-teal-50/40 shadow-md shadow-teal-500/10'
                              : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/50'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <div
                                className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                                  isSelected
                                    ? 'bg-[#00A88F] text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 group-hover:text-slate-900'
                                }`}
                              >
                                {arch.icon}
                              </div>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                {arch.badge}
                              </span>
                            </div>

                            <h4 className="text-xs font-bold text-slate-900">{arch.title}</h4>
                            <p className="text-[11px] text-slate-500 leading-snug mt-1">
                              {arch.desc}
                            </p>
                          </div>

                          {isSelected && (
                            <div className="mt-2 pt-2 border-t border-teal-200/60 flex items-center justify-between text-[10px] text-[#00A88F] font-bold">
                              <span>Selected Archetype</span>
                              <CheckCircle2 className="w-3.5 h-3.5 fill-[#00A88F] text-white" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 2: Identity & Facility Information */}
              {currentStep === 2 && (
                <div className="space-y-3.5 animate-in fade-in duration-200">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Full Legal Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Dr. Amina Bello or Kwame Mensah"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#00A88F] focus:ring-1 focus:ring-[#00A88F]"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Professional Email</label>
                      <input
                        type="email"
                        placeholder="doctor@hospital.org"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#00A88F] focus:ring-1 focus:ring-[#00A88F]"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Jurisdiction / Country</label>
                      <select
                        value={countryCode}
                        onChange={(e) => setCountryCode(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#00A88F] cursor-pointer"
                      >
                        {COUNTRIES_CONFIG.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.flag} {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">
                        Primary Health Facility / Hospital
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Lagos University Hospital"
                        value={facility}
                        onChange={(e) => setFacility(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#00A88F]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">
                        Medical License / National Health ID
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. MED-KE-4091"
                        value={licenseNumber}
                        onChange={(e) => setLicenseNumber(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#00A88F]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">
                      Primary Consultation Language
                    </label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as AfricanLanguage)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#00A88F] cursor-pointer"
                    >
                      {AFRICAN_LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.name} ({l.nativeName}) · {l.region}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* STEP 3: Security Gate & Offline Preferences */}
              {currentStep === 3 && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                      <span>Clinical Vault Password</span>
                      <span className="text-[10px] text-slate-400">Min 8 characters</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="password"
                        placeholder="Create strong clinical passkey..."
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#00A88F]"
                        required
                      />
                    </div>

                    {/* Interactive Animated Password Strength Meter */}
                    <div className="pt-2">
                      <div className="flex items-center justify-between text-[10px] font-bold mb-1">
                        <span className="text-slate-500">Security Grade:</span>
                        <span
                          className={
                            passwordScore === 4
                              ? 'text-emerald-700'
                              : passwordScore >= 2
                              ? 'text-amber-600'
                              : 'text-rose-600'
                          }
                        >
                          {passwordScore === 4
                            ? 'Sovereign Cryptographic Tier'
                            : passwordScore >= 2
                            ? 'Clinical Standard'
                            : 'Requires Strengthening'}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 h-1.5 w-full">
                        <div
                          className={`rounded-full transition-all duration-300 ${
                            passwordScore >= 1 ? 'bg-rose-500' : 'bg-slate-200'
                          }`}
                        />
                        <div
                          className={`rounded-full transition-all duration-300 ${
                            passwordScore >= 2 ? 'bg-amber-500' : 'bg-slate-200'
                          }`}
                        />
                        <div
                          className={`rounded-full transition-all duration-300 ${
                            passwordScore >= 3 ? 'bg-teal-500' : 'bg-slate-200'
                          }`}
                        />
                        <div
                          className={`rounded-full transition-all duration-300 ${
                            passwordScore >= 4 ? 'bg-emerald-500' : 'bg-slate-200'
                          }`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Offline First & Biometric Toggles */}
                  <div className="space-y-2.5 pt-2">
                    <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100/60 transition">
                      <input
                        type="checkbox"
                        checked={offlineSyncEnabled}
                        onChange={(e) => setOfflineSyncEnabled(e.target.checked)}
                        className="mt-0.5 rounded text-[#00A88F] focus:ring-[#00A88F]"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          Enable Offline-First Local Storage (IndexedDB Cache)
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Allows diagnosing and writing clinical notes even with zero cellular signal
                        </p>
                      </div>
                    </label>

                    <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100/60 transition">
                      <input
                        type="checkbox"
                        checked={biometricEnabled}
                        onChange={(e) => setBiometricEnabled(e.target.checked)}
                        className="mt-0.5 rounded text-[#00A88F] focus:ring-[#00A88F]"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          Enable Device Biometric Sensor Verification (Touch ID / Face)
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Enables instantaneous passwordless verification on future logins
                        </p>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              {/* Action Buttons: Next / Back / Submit */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100 mt-4">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentStep((prev) => (prev - 1) as 1 | 2 | 3)}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                ) : (
                  <div />
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-extrabold shadow-lg shadow-teal-500/20 transition active:scale-95 cursor-pointer ml-auto"
                >
                  {currentStep < 3 ? (
                    <>
                      <span>Continue</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                      <span>{isSubmitting ? 'Creating Profile...' : 'Complete Registration (+150 XP)'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer Guarantee */}
        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-4 border-t border-slate-100 mt-4">
          <span className="flex items-center gap-1">
            <Shield className="w-3 h-3 text-[#00A88F]" />
            Africa CDC Health Data Sovereignty Standard
          </span>
          <span>Zero-Telemetry Guarantee</span>
        </div>
      </div>
    </div>
  );
};
