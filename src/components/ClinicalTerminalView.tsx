import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Fingerprint,
  Lock,
  Mail,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Check,
  KeyRound,
  ShieldCheck,
  BookOpen,
  BadgeCheck,
  UserPlus,
  Info,
  ShieldAlert,
  Smartphone,
} from 'lucide-react';
import {
  UserAccount,
  authenticateWithCredentials,
  verifyEmail,
  resendVerificationCode,
  requestPasswordReset,
  resetPassword,
} from '../data/userProfileStore';
import type { UserRole } from '../types';
import { SignUpPanel } from './auth/SignUpPanel';
import { HelpTutorialSection } from './HelpTutorialSection';
import { RoleAuthBootSequence } from './auth/RoleAuthBootSequence';
import { RoleVisualScene } from './auth/RoleVisualScene';
import { ROLE_AUTH_EXPERIENCES, ROLE_AUTH_MAP } from './auth/roleAuthConfig';
import {
  requestHighSecurityClinicalBiometricAccess,
  detectDevicePlatform,
} from '../utils/webAuthn';

export type TerminalAuthMode =
  | 'boot'
  | 'role-select'
  | 'role-auth'
  | 'mfa'
  | 'register'
  | 'verify-email'
  | 'forgot-password'
  | 'help';

interface ClinicalTerminalViewProps {
  allUsers: UserAccount[];
  onLoginSuccess: (user: UserAccount) => void;
  onRegisterUser: (newUser: UserAccount) => void;
  initialMode?: 'login' | 'register';
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
const SANDBOX_OTP_CODE = '742918';

export const ClinicalTerminalView: React.FC<ClinicalTerminalViewProps> = ({
  allUsers,
  onLoginSuccess,
  onRegisterUser,
  initialMode = 'login',
}) => {
  const [authMode, setAuthMode] = useState<TerminalAuthMode>(
    initialMode === 'register' ? 'register' : 'boot'
  );
  const [selectedRole, setSelectedRole] = useState<UserRole>('patient');
  const [activeTab, setActiveTab] = useState<'credentials' | 'biometric'>('credentials');
  const [email, setEmail] = useState(() => allUsers[0]?.email || 'simao.lusimadio@gmail.com');
  const [secondaryId, setSecondaryId] = useState('');
  const [password, setPassword] = useState('HealthPass2026!');
  const [usePinMode, setUsePinMode] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationStage, setVerificationStage] = useState<
    'idle' | 'challenging' | 'hashing' | 'exchanging' | 'granted'
  >('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorShakeKey, setErrorShakeKey] = useState(0);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isScanningBiometric, setIsScanningBiometric] = useState(false);
  const [devicePlatformName, setDevicePlatformName] = useState('');

  // Pending authenticated user awaiting MFA
  const [pendingMfaUser, setPendingMfaUser] = useState<UserAccount | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaPreviewCode, setMfaPreviewCode] = useState(SANDBOX_OTP_CODE);

  // Email Verification & Password Reset fields
  const [verificationCode, setVerificationCode] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Simulated Email Dispatch Preview (for sandboxed preview without SMTP)
  const [simulatedEmail, setSimulatedEmail] = useState<{
    type: 'verification' | 'reset';
    to: string;
    code: string;
    title: string;
    body: string;
  } | null>(null);

  const activeRole = ROLE_AUTH_MAP[selectedRole] || ROLE_AUTH_EXPERIENCES[0];

  const roleUsers = useMemo(
    () => allUsers.filter((u) => u.role === selectedRole),
    [allUsers, selectedRole]
  );

  useEffect(() => {
    setDevicePlatformName(detectDevicePlatform());
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const setErrorWithShake = (msg: string) => {
    setErrorMessage(msg);
    setErrorShakeKey((k) => k + 1);
  };

  const switchMode = (nextMode: TerminalAuthMode) => {
    setAuthMode(nextMode);
    setErrorMessage(null);
    setSuccessMessage(null);
    if (nextMode === 'forgot-password') {
      setResetStep(1);
    }
    if (nextMode === 'role-select') {
      setPendingMfaUser(null);
      setMfaCode('');
      setSimulatedEmail(null);
    }
  };

  const handleSelectRole = (role: UserRole) => {
    const exp = ROLE_AUTH_MAP[role];
    setSelectedRole(role);
    setActiveTab('credentials');
    setUsePinMode(false);
    setErrorMessage(null);
    setSuccessMessage(null);
    setSimulatedEmail(null);
    setSecondaryId('');
    setMfaCode('');
    setPendingMfaUser(null);

    const matched = allUsers.find((u) => u.role === role);
    if (matched) {
      setEmail(matched.email);
      setPassword('HealthPass2026!');
    } else {
      setEmail('');
      setPassword('');
    }
    if (exp.requiresMfa) {
      setMfaPreviewCode(SANDBOX_OTP_CODE);
    }
    setAuthMode('role-auth');
  };

  const triggerVerificationFlow = (userToLogin: UserAccount) => {
    setIsVerifying(true);
    setVerificationStage('challenging');

    window.setTimeout(() => setVerificationStage('hashing'), 320);
    window.setTimeout(() => setVerificationStage('exchanging'), 680);
    window.setTimeout(() => setVerificationStage('granted'), 1050);
    window.setTimeout(() => {
      setIsVerifying(false);
      setVerificationStage('idle');
      if (rememberDevice) {
        try {
          window.localStorage.setItem('ihealth_last_role', userToLogin.role);
        } catch {
          // ignore storage quota errors
        }
      }
      onLoginSuccess(userToLogin);
    }, 1360);
  };

  // 1. Credentials Login
  const handleCredentialLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const result = authenticateWithCredentials(email, password);

    if (result.success && result.user) {
      if (result.requiresEmailVerification) {
        setErrorWithShake('Please verify your email address before opening the workspace.');
        const res = resendVerificationCode(result.user.email);
        if (res.code) {
          setSimulatedEmail({
            type: 'verification',
            to: result.user.email,
            code: res.code,
            title: 'Verify your !Health email',
            body: `Enter code ${res.code} below or use one-click verification to confirm your account.`,
          });
        }
        setEmail(result.user.email);
        setAuthMode('verify-email');
        setResendCooldown(30);
        return;
      }

      if (activeRole.requiresMfa) {
        setPendingMfaUser(result.user);
        setMfaCode('');
        setMfaPreviewCode(SANDBOX_OTP_CODE);
        setSuccessMessage('Credentials verified. Complete your multi-factor check to enter.');
        setAuthMode('mfa');
        return;
      }

      triggerVerificationFlow(result.user);
    } else {
      setErrorWithShake(
        result.error ||
          'Credentials not recognized. Check your identifier and password and try again.'
      );
    }
  };

  // 2. MFA / OTP Challenge Verification
  const handleMfaVerify = (e?: React.FormEvent, directCode?: string) => {
    if (e) e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const codeToCheck = (directCode ?? mfaCode).trim();
    if (codeToCheck.length !== 6) {
      setErrorWithShake('Enter the 6-digit verification code.');
      return;
    }

    if (codeToCheck !== mfaPreviewCode && codeToCheck !== SANDBOX_OTP_CODE) {
      setErrorWithShake('Verification code does not match. Check the preview code and retry.');
      return;
    }

    if (!pendingMfaUser) {
      setErrorWithShake('Session expired. Please sign in again.');
      setAuthMode('role-auth');
      return;
    }

    triggerVerificationFlow(pendingMfaUser);
  };

  // 3. Platform Biometric Sign-In (WebAuthn)
  const handleBiometricScan = async () => {
    setIsScanningBiometric(true);
    setErrorMessage(null);

    try {
      const targetUser =
        allUsers.find((u) => u.email.toLowerCase() === email.trim().toLowerCase()) ||
        roleUsers[0] ||
        allUsers[0];

      if (!targetUser) {
        setIsScanningBiometric(false);
        setErrorWithShake('Select or enter an enrolled account before using biometrics.');
        return;
      }

      const result = await requestHighSecurityClinicalBiometricAccess({
        id: targetUser.id,
        email: targetUser.email,
        fullName: targetUser.fullName,
      });

      setIsScanningBiometric(false);
      if (result.success) {
        if (activeRole.requiresMfa) {
          setPendingMfaUser(targetUser);
          setMfaCode('');
          setMfaPreviewCode(SANDBOX_OTP_CODE);
          setSuccessMessage('Device authenticator confirmed. Complete the MFA challenge.');
          setAuthMode('mfa');
        } else {
          triggerVerificationFlow(targetUser);
        }
      } else {
        setErrorWithShake(
          'Biometric verification was cancelled. Sign in with your credentials instead.'
        );
      }
    } catch {
      setIsScanningBiometric(false);
      setErrorWithShake(
        'Platform biometrics are unavailable on this device. Please use your credentials.'
      );
    }
  };

  // 4. Email Verification
  const handleVerifyEmail = (e?: React.FormEvent, directCode?: string) => {
    if (e) e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const codeToVerify = (directCode ?? verificationCode).trim();
    if (!codeToVerify || codeToVerify.length !== 6) {
      setErrorWithShake('Enter the 6-digit verification code.');
      return;
    }

    const result = verifyEmail(email, codeToVerify);
    if (result.success && result.user) {
      setSuccessMessage('Email verified. Preparing your workspace.');
      setSimulatedEmail(null);
      window.setTimeout(() => {
        triggerVerificationFlow(result.user!);
      }, 650);
    } else {
      setErrorWithShake(
        result.error ||
          'Invalid verification code. Check your preview card or request a new code.'
      );
    }
  };

  // 5. Resend Verification Code
  const handleResendCode = () => {
    if (resendCooldown > 0) return;
    setErrorMessage(null);
    const res = resendVerificationCode(email);
    if (res.success && res.code) {
      setSimulatedEmail({
        type: 'verification',
        to: email,
        code: res.code,
        title: 'New !Health verification code',
        body: `Your updated 6-digit verification code is ${res.code}.`,
      });
      setSuccessMessage(`A fresh verification code was generated for ${email}.`);
      setResendCooldown(30);
    } else {
      setErrorWithShake(res.error || 'Unable to resend verification code.');
    }
  };

  // 6. Password Reset Request (Step 1)
  const handleRequestPasswordReset = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!email.trim()) {
      setErrorWithShake('Enter your registered email address.');
      return;
    }

    const res = requestPasswordReset(email);
    if (res.success && res.resetCode) {
      setSimulatedEmail({
        type: 'reset',
        to: email,
        code: res.resetCode,
        title: '!Health password reset code',
        body: `Use code ${res.resetCode} to set a new password for ${email}.`,
      });
      setResetStep(2);
      setSuccessMessage(`Reset code sent to ${email}. Check the preview card below.`);
    } else {
      setErrorWithShake(res.error || 'No account found with that email address.');
    }
  };

  // 7. Password Reset Execution (Step 2)
  const handleExecutePasswordReset = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (newPassword !== confirmNewPassword) {
      setErrorWithShake('New passwords do not match.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorWithShake('New password must be at least 8 characters long.');
      return;
    }

    const res = resetPassword(email, resetCode, newPassword);
    if (res.success) {
      setSuccessMessage('Password updated. Returning to sign in.');
      setPassword(newPassword);
      setNewPassword('');
      setConfirmNewPassword('');
      setResetCode('');
      setSimulatedEmail(null);
      window.setTimeout(() => {
        setAuthMode('role-auth');
      }, 1050);
    } else {
      setErrorWithShake(res.error || 'Invalid or expired reset code.');
    }
  };

  const getPasswordStrength = (pwd: string) => {
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
    if (/\d/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
    return score;
  };
  const passwordScore = getPasswordStrength(newPassword);

  const stageProgress =
    verificationStage === 'challenging'
      ? 24
      : verificationStage === 'hashing'
      ? 52
      : verificationStage === 'exchanging'
      ? 82
      : verificationStage === 'granted'
      ? 100
      : 0;

  const isRoleEnvironment =
    authMode === 'role-auth' ||
    authMode === 'mfa' ||
    authMode === 'verify-email' ||
    authMode === 'forgot-password';

  return (
    <div
      className="min-h-screen text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif] selection:bg-[#00A88F] selection:text-white transition-colors duration-500 relative overflow-x-hidden"
      style={{
        background: isRoleEnvironment
          ? activeRole.bgGradient
          : 'radial-gradient(ellipse 80% 60% at 15% 15%, rgba(20,184,166,0.16), transparent 60%), radial-gradient(ellipse 70% 55% at 85% 20%, rgba(139,92,246,0.12), transparent 60%), radial-gradient(ellipse 65% 60% at 50% 90%, rgba(14,165,233,0.10), transparent 60%), #040B14',
      }}
    >
      {/* Subtle architectural dot texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(148,163,184,0.35) 1px, transparent 1px)',
          backgroundSize: '30px 30px',
          maskImage: 'radial-gradient(ellipse at 50% 40%, #000 30%, transparent 82%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 50% 40%, #000 30%, transparent 82%)',
        }}
      />

      {/* Cinematic Opening Initialization Sequence (skippable) */}
      <AnimatePresence>
        {authMode === 'boot' && (
          <RoleAuthBootSequence onComplete={() => setAuthMode('role-select')} />
        )}
      </AnimatePresence>

      {/* Main Viewport — Intentionally NO top header bar */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-10 relative z-10">
        <AnimatePresence mode="wait">
          {/* 1. EIGHT-ROLE SELECTION ECOSYSTEM */}
          {authMode === 'role-select' && (
            <motion.section
              key="role-select-stage"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14, scale: 0.985 }}
              transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
              className="w-full max-w-[1280px] space-y-8 py-2"
            >
              {/* Inline Stage Intro (no header bar) */}
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                  <div className="inline-flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00A88F] to-[#045E52] border border-teal-300/35 shadow-[0_0_24px_rgba(20,184,166,0.35)] flex items-center justify-center font-['Manrope'] font-extrabold text-sm text-white">
                      !H
                    </div>
                    <div className="leading-tight">
                      <span className="font-['Manrope'] font-bold text-lg text-white tracking-tight">
                        <span className="text-[#14B8A6]">!</span>Health
                      </span>
                      <span className="block text-[10px] font-mono uppercase tracking-[0.22em] text-slate-400">
                        Sovereign Health Vault
                      </span>
                    </div>
                  </div>
                  <h1 className="font-['Manrope'] text-3xl sm:text-4xl font-bold text-white tracking-tight leading-[1.12]">
                    Choose your healthcare environment
                  </h1>
                  <p className="text-sm text-slate-300/90 leading-relaxed max-w-xl">
                    Eight specialized role environments backed by one unified identity and
                    access-control service. Select your clearance level to authenticate.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/15 text-xs font-semibold text-white transition-colors cursor-pointer inline-flex items-center gap-2 backdrop-blur-md"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-teal-300" />
                    <span>Create Account</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('help')}
                    className="px-4 py-2.5 rounded-xl bg-transparent hover:bg-white/[0.06] border border-slate-700/80 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-2"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                    <span>Help &amp; FAQ</span>
                  </button>
                </div>
              </div>

              {/* 8 Distinct Role Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {ROLE_AUTH_EXPERIENCES.map((exp, idx) => (
                  <motion.button
                    key={exp.role}
                    type="button"
                    onClick={() => handleSelectRole(exp.role)}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.34,
                      delay: idx * 0.04,
                      ease: EASE_OUT_EXPO,
                    }}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.985 }}
                    className="group relative text-left rounded-2xl border border-white/10 bg-[#081322]/75 backdrop-blur-xl overflow-hidden flex flex-col cursor-pointer transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
                    style={{
                      boxShadow: `0 18px 40px -24px rgba(0,0,0,0.85)`,
                    }}
                  >
                    {/* Hover accent rim glow */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl"
                      style={{
                        boxShadow: `inset 0 0 0 1px ${exp.accentHex}88, 0 0 36px -12px ${exp.accentHex}66`,
                      }}
                    />

                    {/* Visual miniature environment */}
                    <div
                      className="relative h-36 w-full border-b border-white/[0.07] overflow-hidden"
                      style={{ background: exp.bgGradient }}
                    >
                      <RoleVisualScene role={exp.role} compact />
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between text-[10px] font-mono">
                        <span className="text-white/85 font-semibold tracking-wider">
                          {exp.code}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-white/75">
                          <span
                            className="w-1.5 h-1.5 rounded-full animate-pulse"
                            style={{ backgroundColor: exp.accentHex }}
                          />
                          {exp.requiresMfa ? 'MFA' : 'STD'}
                        </span>
                      </div>
                    </div>

                    {/* Card metadata */}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <p
                          className="text-[10px] font-mono uppercase tracking-[0.14em] truncate"
                          style={{ color: exp.accentHex }}
                        >
                          {exp.classification}
                        </p>
                        <h2 className="font-['Manrope'] text-[15px] font-bold text-white leading-snug group-hover:text-white transition-colors">
                          {exp.roleTitle}
                        </h2>
                        <p className="text-[11px] font-medium text-slate-400 tracking-wide">
                          {exp.identityTitle}
                        </p>
                        <p className="text-xs text-slate-300/80 leading-relaxed line-clamp-2 pt-0.5">
                          {exp.shortDescription}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2.5 border-t border-white/[0.07] text-[11px] font-semibold">
                        <span className="text-slate-400 group-hover:text-slate-200 transition-colors">
                          {exp.badgeText}
                        </span>
                        <span
                          className="inline-flex items-center gap-1 transition-transform duration-200 group-hover:translate-x-1"
                          style={{ color: exp.accentHex }}
                        >
                          Enter
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.section>
          )}

          {/* 2. HELP & TUTORIAL VIEW */}
          {authMode === 'help' && (
            <motion.div
              key="help-view"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
              className="w-full max-w-5xl"
            >
              <HelpTutorialSection
                onClose={() => switchMode('role-select')}
                onOpenAuthModal={(m) => {
                  const mapped =
                    m === 'verify' ? 'verify-email' : m === 'login' ? 'role-select' : m;
                  switchMode(mapped as TerminalAuthMode);
                }}
              />
            </motion.div>
          )}

          {/* 3. REGISTRATION VIEW */}
          {authMode === 'register' && (
            <motion.div
              key="register-view"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
              className="w-full max-w-4xl space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 px-1">
                <div>
                  <button
                    type="button"
                    onClick={() => switchMode('role-select')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer mb-2"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>All 8 role environments</span>
                  </button>
                  <h2 className="font-['Manrope'] text-2xl sm:text-3xl font-bold text-white tracking-tight">
                    Create your !Health account
                  </h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Choose your clinical role and enroll verified credentials.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => switchMode('role-select')}
                  className="text-xs font-medium text-teal-300 hover:text-teal-200 transition-colors cursor-pointer self-start sm:self-auto"
                >
                  Already registered? Choose role
                </button>
              </div>
              <div className="rounded-3xl shadow-2xl overflow-hidden border border-slate-800/80">
                <SignUpPanel
                  onRegisterSuccess={(user, code) => {
                    onRegisterUser(user);
                    setSelectedRole(user.role);
                    setEmail(user.email);
                    if (code) {
                      setSimulatedEmail({
                        type: 'verification',
                        to: user.email,
                        code,
                        title: 'Verify your !Health account',
                        body: `Welcome to !Health, ${user.fullName}. Enter code ${code} or click verify below to activate your workspace.`,
                      });
                      setSuccessMessage(
                        `Account created for ${user.fullName}. Please verify your email to finish.`
                      );
                      setResendCooldown(30);
                      setAuthMode('verify-email');
                    } else {
                      triggerVerificationFlow(user);
                    }
                  }}
                  onSwitchToLogin={() => switchMode('role-select')}
                />
              </div>
            </motion.div>
          )}

          {/* 4. ROLE-SPECIFIC SPLIT-SCREEN AUTHENTICATION ENVIRONMENT */}
          {isRoleEnvironment && (
            <motion.div
              key={`role-env-${selectedRole}`}
              initial={{ opacity: 0, y: 18, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.99 }}
              transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
              className="w-full max-w-[1160px] space-y-4"
            >
              {/* Floating back control (no header bar) */}
              <div className="flex items-center justify-between px-1">
                <button
                  type="button"
                  onClick={() => switchMode('role-select')}
                  className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to role selection</span>
                </button>
                <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: activeRole.accentHex }}
                  />
                  <span>
                    {activeRole.code} · {activeRole.stageTag}
                  </span>
                </div>
              </div>

              <div
                className={`rounded-3xl overflow-hidden border ${activeRole.panelBorder} bg-[#06111F]/65 backdrop-blur-2xl shadow-2xl shadow-black/55 grid grid-cols-1 lg:grid-cols-12 items-stretch`}
              >
                {/* Left: Role-Specific Animated Visual Environment */}
                <div className="lg:col-span-6 p-6 sm:p-9 border-b lg:border-b-0 lg:border-r border-white/[0.08] flex flex-col justify-between gap-6 relative overflow-hidden">
                  <div className="space-y-2 relative z-10">
                    <p
                      className="text-[10px] font-mono uppercase tracking-[0.2em]"
                      style={{ color: activeRole.accentHex }}
                    >
                      {activeRole.classification}
                    </p>
                    <h2 className="font-['Manrope'] text-2xl sm:text-3xl font-bold text-white tracking-tight">
                      {activeRole.identityTitle}
                    </h2>
                    <p className="text-sm text-slate-300/90 leading-relaxed max-w-md">
                      {activeRole.shortDescription}
                    </p>
                  </div>

                  {/* Bespoke animated scene */}
                  <div className="relative h-60 sm:h-72 w-full rounded-2xl border border-white/[0.08] bg-black/20 overflow-hidden">
                    <RoleVisualScene role={activeRole.role} />
                  </div>

                  {/* Feature highlights & honest transparency notices */}
                  <div className="space-y-4 relative z-10">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activeRole.features.map((feat) => (
                        <div
                          key={feat}
                          className="flex items-start gap-2 text-xs text-slate-200/90"
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                            style={{ backgroundColor: activeRole.accentHex }}
                          />
                          <span className="leading-snug">{feat}</span>
                        </div>
                      ))}
                    </div>

                    {activeRole.demoNotice && (
                      <div className="p-3 rounded-xl bg-rose-950/35 border border-rose-400/25 text-[11px] text-rose-100/90 flex items-start gap-2">
                        <Info className="w-3.5 h-3.5 text-rose-300 shrink-0 mt-0.5" />
                        <span>{activeRole.demoNotice}</span>
                      </div>
                    )}

                    {activeRole.securityNote && (
                      <div className="p-3 rounded-xl bg-amber-950/35 border border-amber-400/25 text-[11px] text-amber-100/90 flex items-start gap-2">
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                        <span>{activeRole.securityNote}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Glassmorphism Authentication Card */}
                <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between bg-slate-950/50">
                  <div className="space-y-6">
                    {/* Role Header */}
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                        <BadgeCheck
                          className="w-4 h-4 shrink-0"
                          style={{ color: activeRole.accentHex }}
                        />
                        <span>{activeRole.badgeText}</span>
                      </div>
                      <h3 className="font-['Manrope'] text-2xl font-bold text-white tracking-tight">
                        {authMode === 'role-auth' && `Sign in · ${activeRole.roleTitle}`}
                        {authMode === 'mfa' && activeRole.mfaLabel}
                        {authMode === 'verify-email' && 'Verify your email'}
                        {authMode === 'forgot-password' && 'Reset your password'}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {authMode === 'role-auth' &&
                          'Authenticated through the unified !Health IAM service.'}
                        {authMode === 'mfa' &&
                          'Enter the 6-digit multi-factor code to unlock this clearance level.'}
                        {authMode === 'verify-email' &&
                          `Enter the 6-digit code sent to ${email || 'your email'}.`}
                        {authMode === 'forgot-password' &&
                          (resetStep === 1
                            ? 'Enter your registered email to receive a 6-digit recovery code.'
                            : 'Enter the recovery code and choose a strong new password.')}
                      </p>
                    </div>

                    {/* Method Switcher (Credentials / Biometrics) */}
                    {authMode === 'role-auth' &&
                      !isVerifying &&
                      activeRole.supportsBiometric && (
                        <div className="relative grid grid-cols-2 p-1 rounded-xl bg-black/35 border border-white/10">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('credentials');
                              setErrorMessage(null);
                            }}
                            className={`relative z-10 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
                              activeTab === 'credentials'
                                ? 'text-white'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Credentials</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('biometric');
                              setErrorMessage(null);
                            }}
                            className={`relative z-10 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
                              activeTab === 'biometric'
                                ? 'text-white'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <Fingerprint className="w-3.5 h-3.5" />
                            <span>Biometrics</span>
                          </button>
                          <motion.div
                            layoutId="role-auth-method-indicator"
                            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                            className="absolute inset-y-1 w-[calc(50%-4px)] rounded-lg"
                            style={{
                              left: activeTab === 'credentials' ? 4 : 'calc(50%)',
                              backgroundColor: activeRole.accentHex,
                            }}
                          />
                        </div>
                      )}

                    {/* Error / Success Banners with Shake */}
                    <AnimatePresence initial={false}>
                      {errorMessage && (
                        <motion.div
                          key={`err-${errorShakeKey}`}
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0, x: [0, -8, 8, -5, 5, -2, 0] }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.36 }}
                          className="p-3 rounded-xl bg-rose-950/65 border border-rose-500/45 text-rose-100 text-xs flex items-start gap-2.5"
                        >
                          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <span className="leading-relaxed">{errorMessage}</span>
                        </motion.div>
                      )}

                      {successMessage && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18 }}
                          className="p-3 rounded-xl bg-emerald-950/65 border border-emerald-500/40 text-emerald-100 text-xs flex items-start gap-2.5"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span className="leading-relaxed">{successMessage}</span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Simulated Email Preview (Email verification & reset) */}
                    <AnimatePresence>
                      {simulatedEmail && (
                        <motion.div
                          initial={{ opacity: 0, y: -8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          className="p-4 rounded-xl bg-slate-900/90 border border-teal-500/35 space-y-2.5"
                        >
                          <div className="flex items-center justify-between text-[11px] text-teal-300 border-b border-slate-800 pb-2">
                            <span className="font-semibold flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5" />
                              <span>Email Preview</span>
                            </span>
                            <span className="font-mono text-slate-400 truncate max-w-[180px]">
                              {simulatedEmail.to}
                            </span>
                          </div>
                          <div className="text-xs space-y-0.5">
                            <p className="font-semibold text-white">{simulatedEmail.title}</p>
                            <p className="text-slate-300 text-[11px] leading-relaxed">
                              {simulatedEmail.body}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 font-mono text-sm font-bold tracking-widest text-teal-300 tabular-nums">
                              {simulatedEmail.code}
                            </span>
                            {simulatedEmail.type === 'verification' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setVerificationCode(simulatedEmail.code);
                                  handleVerifyEmail(undefined, simulatedEmail.code);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-[#00A88F] hover:bg-[#00947d] text-white text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Verify Now</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setResetCode(simulatedEmail.code);
                                  setResetStep(2);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-[#00A88F] hover:bg-[#00947d] text-white text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Use Code</span>
                              </button>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Active Form Stage */}
                    <AnimatePresence mode="wait">
                      {isVerifying ? (
                        <motion.div
                          key="verifying-stage"
                          initial={{ opacity: 0, scale: 0.96 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.22 }}
                          className="py-12 flex flex-col items-center justify-center text-center space-y-5"
                        >
                          <div className="relative w-20 h-20 flex items-center justify-center">
                            <motion.div
                              className="absolute inset-0 rounded-full border"
                              style={{ borderColor: `${activeRole.accentHex}66` }}
                              animate={{ scale: [1, 1.45], opacity: [0.7, 0] }}
                              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                            />
                            <div
                              className="w-16 h-16 rounded-2xl border flex items-center justify-center"
                              style={{
                                backgroundColor: activeRole.accentSoft,
                                borderColor: `${activeRole.accentHex}99`,
                                color: activeRole.accentHex,
                              }}
                            >
                              {verificationStage === 'granted' ? (
                                <ShieldCheck className="w-8 h-8 text-emerald-400" />
                              ) : (
                                <Lock className="w-7 h-7" />
                              )}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <h4 className="text-base font-bold text-white font-['Manrope']">
                              {verificationStage === 'granted'
                                ? 'Access granted'
                                : 'Completing secure handshake'}
                            </h4>
                            <p
                              className="text-xs font-mono"
                              style={{ color: activeRole.accentHex }}
                            >
                              {verificationStage === 'challenging' &&
                                'Verifying credential signature...'}
                              {verificationStage === 'hashing' &&
                                `Confirming ${activeRole.classification.toLowerCase()}...`}
                              {verificationStage === 'exchanging' &&
                                'Synchronizing local vault session...'}
                              {verificationStage === 'granted' &&
                                `Entering ${activeRole.roleTitle}`}
                            </p>
                          </div>

                          <div className="w-60 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <motion.div
                              className="h-full"
                              style={{
                                background: `linear-gradient(90deg, ${activeRole.accentHex}, ${activeRole.secondaryHex})`,
                              }}
                              initial={{ width: '0%' }}
                              animate={{ width: `${stageProgress}%` }}
                              transition={{ duration: 0.32, ease: EASE_OUT_EXPO }}
                            />
                          </div>
                        </motion.div>
                      ) : authMode === 'mfa' ? (
                        <motion.form
                          key="mfa-form"
                          onSubmit={handleMfaVerify}
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                          className="space-y-4"
                        >
                          <div className="p-3.5 rounded-xl bg-black/35 border border-white/10 space-y-2">
                            <div className="flex items-center justify-between text-[11px] text-slate-300">
                              <span className="inline-flex items-center gap-1.5 font-medium">
                                <Smartphone className="w-3.5 h-3.5" />
                                <span>Preview Authenticator Code</span>
                              </span>
                              <span className="font-mono text-slate-400">
                                {pendingMfaUser?.email || email}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-bold text-lg tracking-[0.28em] text-white tabular-nums">
                                {mfaPreviewCode}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setMfaCode(mfaPreviewCode);
                                  handleMfaVerify(undefined, mfaPreviewCode);
                                }}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer"
                                style={{ backgroundColor: activeRole.accentHex }}
                              >
                                Fill &amp; Verify
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-300">
                              6-digit MFA / OTP code
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              value={mfaCode}
                              onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))}
                              placeholder="000000"
                              className="w-full px-3.5 py-3 bg-black/40 rounded-xl text-center font-mono font-bold text-xl tracking-[0.35em] text-white border border-white/15 focus:outline-none focus:border-white/50 tabular-nums transition-colors"
                              required
                            />
                          </div>

                          <button
                            type="submit"
                            className="w-full py-3 rounded-xl text-white font-semibold text-sm transition-opacity hover:opacity-95 cursor-pointer flex items-center justify-center gap-2"
                            style={{ backgroundColor: activeRole.accentHex }}
                          >
                            <span>Verify &amp; Enter Workspace</span>
                            <ShieldCheck className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => switchMode('role-auth')}
                            className="w-full text-center text-xs text-slate-400 hover:text-white transition-colors cursor-pointer pt-1"
                          >
                            Back to credentials
                          </button>
                        </motion.form>
                      ) : authMode === 'verify-email' ? (
                        <motion.form
                          key="verify-form"
                          onSubmit={handleVerifyEmail}
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                          className="space-y-4"
                        >
                          <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-300">
                              Account email
                            </label>
                            <input
                              type="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              className="w-full px-3.5 py-2.5 bg-black/40 rounded-xl text-sm text-white border border-white/15 focus:outline-none focus:border-teal-400 transition-colors"
                              required
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-300">
                              6-digit code
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              value={verificationCode}
                              onChange={(e) =>
                                setVerificationCode(e.target.value.replace(/\D/g, ''))
                              }
                              placeholder="000000"
                              className="w-full px-3.5 py-3 bg-black/40 rounded-xl text-center font-mono font-bold text-xl tracking-[0.35em] text-teal-300 border border-white/15 focus:outline-none focus:border-teal-400 tabular-nums transition-colors"
                              required
                            />
                            <p className="text-[11px] text-slate-400 text-center">
                              Use the code above or sandbox code{' '}
                              <span className="font-mono text-slate-200">
                                {SANDBOX_OTP_CODE}
                              </span>
                              .
                            </p>
                          </div>

                          <button
                            type="submit"
                            className="w-full py-3 bg-[#00A88F] hover:bg-[#00947d] text-white font-semibold text-sm rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2"
                          >
                            <span>Verify Email</span>
                            <Check className="w-4 h-4" />
                          </button>

                          <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-white/10">
                            <button
                              type="button"
                              onClick={handleResendCode}
                              disabled={resendCooldown > 0}
                              className={`font-medium cursor-pointer ${
                                resendCooldown > 0
                                  ? 'text-slate-500 cursor-not-allowed'
                                  : 'text-teal-300 hover:underline'
                              }`}
                            >
                              {resendCooldown > 0
                                ? `Resend in ${resendCooldown}s`
                                : 'Resend code'}
                            </button>
                            <button
                              type="button"
                              onClick={() => switchMode('role-auth')}
                              className="text-slate-300 hover:text-white font-medium cursor-pointer"
                            >
                              Back to sign in
                            </button>
                          </div>
                        </motion.form>
                      ) : authMode === 'forgot-password' ? (
                        <motion.div
                          key="reset-form"
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                          className="space-y-4"
                        >
                          {resetStep === 1 ? (
                            <form
                              onSubmit={handleRequestPasswordReset}
                              className="space-y-4"
                            >
                              <div className="space-y-1.5">
                                <label className="text-xs font-medium text-slate-300">
                                  Registered email
                                </label>
                                <div className="relative">
                                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                                  <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="name@hospital.org"
                                    className="w-full pl-10 pr-4 py-2.5 bg-black/40 rounded-xl text-sm text-white placeholder-slate-500 border border-white/15 focus:outline-none focus:border-teal-400 transition-colors"
                                    required
                                  />
                                </div>
                              </div>

                              <button
                                type="submit"
                                className="w-full py-3 bg-[#00A88F] hover:bg-[#00947d] text-white font-semibold text-sm rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2"
                              >
                                <span>Send Recovery Code</span>
                                <ArrowRight className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => switchMode('role-auth')}
                                className="w-full text-center text-xs text-slate-400 hover:text-white transition-colors cursor-pointer pt-1"
                              >
                                Back to sign in
                              </button>
                            </form>
                          ) : (
                            <form
                              onSubmit={handleExecutePasswordReset}
                              className="space-y-3.5"
                            >
                              <div className="space-y-1.5">
                                <label className="text-xs font-medium text-slate-300">
                                  6-digit recovery code
                                </label>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={6}
                                  value={resetCode}
                                  onChange={(e) =>
                                    setResetCode(e.target.value.replace(/\D/g, ''))
                                  }
                                  placeholder="000000"
                                  className="w-full px-3.5 py-2.5 bg-black/40 rounded-xl text-center font-mono font-bold text-lg tracking-[0.35em] text-teal-300 border border-white/15 focus:outline-none focus:border-teal-400 tabular-nums"
                                  required
                                />
                              </div>

                              <div className="space-y-1.5">
                                <label className="text-xs font-medium text-slate-300">
                                  New password
                                </label>
                                <div className="relative">
                                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                                  <input
                                    type="password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="Minimum 8 characters"
                                    className="w-full pl-10 pr-4 py-2.5 bg-black/40 rounded-xl text-sm text-white placeholder-slate-500 border border-white/15 focus:outline-none focus:border-teal-400"
                                    required
                                  />
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                <label className="text-xs font-medium text-slate-300">
                                  Confirm password
                                </label>
                                <input
                                  type="password"
                                  value={confirmNewPassword}
                                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                                  placeholder="Re-enter new password"
                                  className="w-full px-3.5 py-2.5 bg-black/40 rounded-xl text-sm text-white placeholder-slate-500 border border-white/15 focus:outline-none focus:border-teal-400"
                                  required
                                />
                              </div>

                              {newPassword && (
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between text-[11px]">
                                    <span className="text-slate-400">
                                      Password strength
                                    </span>
                                    <span
                                      className={
                                        passwordScore === 4
                                          ? 'text-emerald-400 font-medium'
                                          : passwordScore >= 2
                                          ? 'text-amber-300 font-medium'
                                          : 'text-rose-400 font-medium'
                                      }
                                    >
                                      {passwordScore === 4
                                        ? 'Strong'
                                        : passwordScore >= 2
                                        ? 'Fair'
                                        : 'Weak'}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-4 gap-1.5 h-1.5">
                                    {[1, 2, 3, 4].map((level) => (
                                      <div
                                        key={level}
                                        className={`rounded-full transition-colors ${
                                          passwordScore >= level
                                            ? level === 1
                                              ? 'bg-rose-500'
                                              : level === 2
                                              ? 'bg-amber-400'
                                              : level === 3
                                              ? 'bg-teal-400'
                                              : 'bg-emerald-400'
                                            : 'bg-slate-800'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                </div>
                              )}

                              <div className="flex gap-2.5 pt-1">
                                <button
                                  type="button"
                                  onClick={() => setResetStep(1)}
                                  className="px-4 py-2.5 rounded-xl border border-slate-700 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
                                >
                                  Back
                                </button>
                                <button
                                  type="submit"
                                  className="flex-1 py-2.5 bg-[#00A88F] hover:bg-[#00947d] text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2"
                                >
                                  <span>Update Password</span>
                                  <Check className="w-4 h-4" />
                                </button>
                              </div>
                            </form>
                          )}
                        </motion.div>
                      ) : activeTab === 'credentials' ? (
                        <motion.form
                          key="credentials-form"
                          onSubmit={handleCredentialLogin}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 8 }}
                          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                          className="space-y-4"
                        >
                          {/* Enrolled Account Selector */}
                          {allUsers.length > 0 && (
                            <div className="space-y-1.5">
                              <label className="text-xs font-medium text-slate-300">
                                Enrolled account
                              </label>
                              <select
                                value={email}
                                onChange={(e) => {
                                  const nextEmail = e.target.value;
                                  setEmail(nextEmail);
                                  setPassword('HealthPass2026!');
                                  setErrorMessage(null);
                                  const found = allUsers.find(
                                    (u) => u.email === nextEmail
                                  );
                                  if (found && found.role !== selectedRole) {
                                    setSelectedRole(found.role);
                                  }
                                }}
                                className="w-full bg-black/40 text-slate-200 text-xs py-2.5 px-3.5 rounded-xl border border-white/15 focus:outline-none focus:border-white/40 cursor-pointer"
                              >
                                <option value="">Choose an enrolled account</option>
                                {roleUsers.length > 0 && (
                                  <optgroup label={activeRole.roleTitle}>
                                    {roleUsers.map((u) => (
                                      <option key={u.id} value={u.email}>
                                        {u.fullName} · {u.email}
                                      </option>
                                    ))}
                                  </optgroup>
                                )}
                                <optgroup label="All enrolled roles">
                                  {allUsers
                                    .filter((u) => u.role !== selectedRole)
                                    .map((u) => (
                                      <option key={u.id} value={u.email}>
                                        {u.fullName} ({u.role}) · {u.email}
                                      </option>
                                    ))}
                                </optgroup>
                              </select>
                            </div>
                          )}

                          {/* Primary Role-Specific Identifier */}
                          <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-300">
                              {activeRole.idFieldLabel}
                            </label>
                            <div className="relative">
                              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                              <input
                                type="text"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder={activeRole.idFieldPlaceholder}
                                autoComplete="username"
                                className="w-full pl-10 pr-4 py-2.5 bg-black/40 rounded-xl text-sm text-white placeholder-slate-500 border border-white/15 focus:outline-none focus:border-white/45 transition-colors"
                                required
                              />
                            </div>
                          </div>

                          {/* Optional Secondary Institutional Credential */}
                          <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-300 flex items-center justify-between">
                              <span>{activeRole.secondaryIdLabel}</span>
                              <span className="text-[10px] font-mono text-slate-500">
                                Optional
                              </span>
                            </label>
                            <input
                              type="text"
                              value={secondaryId}
                              onChange={(e) => setSecondaryId(e.target.value)}
                              placeholder={activeRole.secondaryIdPlaceholder}
                              className="w-full px-3.5 py-2.5 bg-black/30 rounded-xl text-sm text-white placeholder-slate-500 border border-white/10 focus:outline-none focus:border-white/35 transition-colors"
                            />
                          </div>

                          {/* Password / Field PIN Input */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-medium text-slate-300">
                                {usePinMode ? 'Field PIN' : 'Password'}
                              </label>
                              <div className="flex items-center gap-3">
                                {activeRole.supportsPinOption && (
                                  <button
                                    type="button"
                                    onClick={() => setUsePinMode((p) => !p)}
                                    className="text-[11px] text-amber-300 hover:text-amber-200 transition-colors cursor-pointer font-medium"
                                  >
                                    {usePinMode ? 'Use password' : 'Use PIN mode'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => switchMode('forgot-password')}
                                  className="text-xs transition-colors cursor-pointer font-medium hover:underline"
                                  style={{ color: activeRole.accentHex }}
                                >
                                  Forgot password?
                                </button>
                              </div>
                            </div>
                            <div className="relative">
                              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                              <input
                                type={showPassword ? 'text' : 'password'}
                                inputMode={usePinMode ? 'numeric' : undefined}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder={
                                  usePinMode ? 'Enter field PIN' : 'Enter your password'
                                }
                                autoComplete="current-password"
                                className="w-full pl-10 pr-10 py-2.5 bg-black/40 rounded-xl text-sm text-white placeholder-slate-500 border border-white/15 focus:outline-none focus:border-white/45 transition-colors"
                                required
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={
                                  showPassword ? 'Hide password' : 'Show password'
                                }
                                className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-200 cursor-pointer"
                              >
                                {showPassword ? (
                                  <EyeOff className="w-4 h-4" />
                                ) : (
                                  <Eye className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Remember Device */}
                          <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={rememberDevice}
                              onChange={(e) => setRememberDevice(e.target.checked)}
                              className="w-3.5 h-3.5 rounded border-slate-600 bg-black/40 accent-teal-500"
                            />
                            <span>Remember this trusted device</span>
                          </label>

                          <motion.button
                            type="submit"
                            whileTap={{ scale: 0.99 }}
                            className="w-full py-3 text-white font-semibold text-sm rounded-xl transition-opacity hover:opacity-95 cursor-pointer flex items-center justify-center gap-2 mt-1"
                            style={{
                              backgroundColor: activeRole.accentHex,
                              boxShadow: `0 12px 30px -12px ${activeRole.accentHex}99`,
                            }}
                          >
                            <span>
                              {activeRole.requiresMfa
                                ? 'Continue to MFA Check'
                                : 'Sign In Securely'}
                            </span>
                            <ArrowRight className="w-4 h-4" />
                          </motion.button>
                        </motion.form>
                      ) : (
                        <motion.div
                          key="biometric-panel"
                          initial={{ opacity: 0, x: 8 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -8 }}
                          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                          className="py-8 flex flex-col items-center justify-center text-center space-y-5"
                        >
                          <div className="relative w-24 h-24 flex items-center justify-center">
                            <motion.div
                              className="absolute inset-0 rounded-full border"
                              style={{ borderColor: `${activeRole.accentHex}55` }}
                              animate={
                                isScanningBiometric
                                  ? { scale: [1, 1.35], opacity: [0.85, 0] }
                                  : { scale: 1, opacity: 0.35 }
                              }
                              transition={{
                                duration: 1.2,
                                repeat: isScanningBiometric ? Infinity : 0,
                                ease: 'easeOut',
                              }}
                            />
                            <div
                              className="relative w-20 h-20 rounded-2xl bg-black/45 border flex items-center justify-center overflow-hidden"
                              style={{ borderColor: `${activeRole.accentHex}77` }}
                            >
                              <Fingerprint
                                className="w-10 h-10"
                                style={{ color: activeRole.accentHex }}
                              />
                              {isScanningBiometric && (
                                <motion.div
                                  className="absolute inset-x-0 h-0.5"
                                  style={{
                                    backgroundColor: activeRole.accentHex,
                                    boxShadow: `0 0 12px ${activeRole.accentHex}`,
                                  }}
                                  animate={{ y: [-34, 34, -34] }}
                                  transition={{
                                    duration: 1.4,
                                    repeat: Infinity,
                                    ease: 'easeInOut',
                                  }}
                                />
                              )}
                            </div>
                          </div>

                          <div className="space-y-1.5 max-w-xs">
                            <h4 className="text-sm font-semibold text-white font-['Manrope']">
                              Hardware device authenticator
                            </h4>
                            <p className="text-xs text-slate-400 leading-relaxed">
                              {devicePlatformName
                                ? `Invokes ${devicePlatformName} via WebAuthn for ${
                                    email || activeRole.roleTitle
                                  }.`
                                : 'Invokes your device WebAuthn authenticator to verify presence.'}
                            </p>
                          </div>

                          <motion.button
                            type="button"
                            disabled={isScanningBiometric}
                            onClick={handleBiometricScan}
                            whileTap={{ scale: 0.985 }}
                            className="w-full max-w-xs py-3 rounded-xl text-white font-semibold text-xs transition-opacity hover:opacity-95 disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
                            style={{ backgroundColor: activeRole.accentHex }}
                          >
                            <Fingerprint className="w-4 h-4" />
                            <span>
                              {isScanningBiometric
                                ? 'Awaiting device confirmation...'
                                : 'Verify with Device Authenticator'}
                            </span>
                          </motion.button>

                          <p className="text-[11px] text-slate-500 max-w-xs leading-relaxed">
                            Verification relies on your device platform authenticator — visual
                            motion alone never grants access.
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Subtle Footer Links inside Auth Card */}
                  <div className="pt-6 mt-6 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="text-slate-300 hover:text-white transition-colors cursor-pointer font-medium"
                    >
                      Need an account? Create one
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('help')}
                      className="text-slate-400 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Help &amp; FAQ</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};
