import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Fingerprint,
  Lock,
  Mail,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Check,
  KeyRound,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';
import {
  UserAccount,
  authenticateWithCredentials,
  verifyEmail,
  resendVerificationCode,
  requestPasswordReset,
  resetPassword,
} from '../data/userProfileStore';
import { SignUpPanel } from './auth/SignUpPanel';
import {
  checkSupabaseBackendStatus,
  supabaseSignIn,
  supabaseRequestPasswordReset,
} from '../lib/supabaseApi';
import { HelpTutorialSection } from './HelpTutorialSection';
import { AuthMotionBackdrop } from './auth/AuthMotionBackdrop';
import { PrivacyGovernanceCentre } from './privacy/PrivacyGovernanceCentre';
import { PrivacyFooter, type PrivacyCentreSection } from './privacy/PrivacyFooter';
import { PRIVACY_POLICY_PAGES } from '../data/privacyFrameworkData';
import {
  requestHighSecurityClinicalBiometricAccess,
  detectDevicePlatform,
} from '../utils/webAuthn';
import { useIsMobileOrTablet } from '../utils/device';

export type TerminalAuthMode =
  | 'login'
  | 'register'
  | 'verify-email'
  | 'forgot-password'
  | 'help'
  | 'privacy';

interface ClinicalTerminalViewProps {
  allUsers: UserAccount[];
  onLoginSuccess: (user: UserAccount) => void;
  onRegisterUser: (newUser: UserAccount) => void;
  initialMode?: 'login' | 'register';
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const ClinicalTerminalView: React.FC<ClinicalTerminalViewProps> = ({
  allUsers,
  onLoginSuccess,
  onRegisterUser,
  initialMode = 'login',
}) => {
  const isMobileOrTablet = useIsMobileOrTablet();

  const [authMode, setAuthMode] = useState<TerminalAuthMode>(initialMode);
  const [activeTab, setActiveTab] = useState<'credentials' | 'biometric'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationStage, setVerificationStage] = useState<
    'idle' | 'challenging' | 'hashing' | 'exchanging' | 'granted'
  >('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [heartRate, setHeartRate] = useState(72);
  const [isScanningBiometric, setIsScanningBiometric] = useState(false);
  const [devicePlatformName, setDevicePlatformName] = useState('');

  // Email Verification & Password Reset fields
  const [verificationCode, setVerificationCode] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [privacyTarget, setPrivacyTarget] = useState<{
    slug?: string;
    section?: PrivacyCentreSection;
  }>({});

  // Simulated Email Dispatch Preview (for sandboxed preview without SMTP)
  const [simulatedEmail, setSimulatedEmail] = useState<{
    type: 'verification' | 'reset';
    to: string;
    code: string;
    title: string;
    body: string;
  } | null>(null);

  useEffect(() => {
    setDevicePlatformName(detectDevicePlatform());
  }, []);

  // Support direct hash links like #/privacy-policy or #/paia-manual on the auth screen
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const h = window.location.hash.replace(/^#/, '');
    if (h === '/trust-centre') {
      setPrivacyTarget({ section: 'trust' });
      setAuthMode('privacy');
    } else if (h === '/consent-management') {
      setPrivacyTarget({ section: 'consent' });
      setAuthMode('privacy');
    } else if (PRIVACY_POLICY_PAGES.some((p) => p.slug === h)) {
      setPrivacyTarget({ slug: h, section: 'directory' });
      setAuthMode('privacy');
    }
  }, []);

  // Ensure biometric tab can never stay active on desktop viewports
  useEffect(() => {
    if (!isMobileOrTablet && activeTab === 'biometric') {
      setActiveTab('credentials');
    }
  }, [isMobileOrTablet, activeTab]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  // Subtle physiological rhythm readout
  useEffect(() => {
    const interval = window.setInterval(() => {
      setHeartRate((prev) => {
        const delta = Math.floor(Math.random() * 5) - 2;
        const next = prev + delta;
        return next >= 68 && next <= 76 ? next : 72;
      });
    }, 2600);
    return () => window.clearInterval(interval);
  }, []);

  const switchMode = (nextMode: TerminalAuthMode) => {
    setAuthMode(nextMode);
    setErrorMessage(null);
    setSuccessMessage(null);
    if (nextMode === 'forgot-password') {
      setResetStep(1);
    }
    if (nextMode !== 'privacy' && typeof window !== 'undefined' && window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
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
      onLoginSuccess(userToLogin);
    }, 1360);
  };

  // 1. Credentials Login (uses Supabase Auth when configured, else preview local fallback)
  const handleCredentialLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const status = await checkSupabaseBackendStatus();
    if (status.supabaseConfigured) {
      const sbResult = await supabaseSignIn(email, password);
      if (sbResult.ok && sbResult.user) {
        triggerVerificationFlow(sbResult.user);
      } else {
        setErrorMessage(
          sbResult.error || 'Email or password not recognized. Please check your credentials and try again.'
        );
      }
      return;
    }

    const result = authenticateWithCredentials(email, password);

    if (result.success && result.user) {
      if (result.requiresEmailVerification) {
        setErrorMessage('Please verify your email address before opening the workspace.');
        const res = resendVerificationCode(result.user.email);
        if (res.code) {
          setSimulatedEmail({
            type: 'verification',
            to: result.user.email,
            code: res.code,
            title: 'Verify your !health email',
            body: `Enter code ${res.code} below or use one-click verification to confirm your account.`,
          });
        }
        setEmail(result.user.email);
        setAuthMode('verify-email');
        setResendCooldown(30);
        return;
      }
      triggerVerificationFlow(result.user);
    } else {
      setErrorMessage(
        result.error ||
          'Email or password not recognized. Please check your credentials and try again.'
      );
    }
  };

  // 2. Platform Biometric Sign-In (WebAuthn — Mobile & Tablet Only)
  const handleBiometricScan = async () => {
    if (!isMobileOrTablet) return;
    setIsScanningBiometric(true);
    setErrorMessage(null);

    try {
      const targetUser =
        allUsers.find((u) => u.email.toLowerCase() === email.trim().toLowerCase()) ||
        allUsers[0];
      if (!targetUser) {
        setIsScanningBiometric(false);
        setErrorMessage('No registered account found. Please create an account first.');
        return;
      }
      const result = await requestHighSecurityClinicalBiometricAccess({
        id: targetUser.id,
        email: targetUser.email,
        fullName: targetUser.fullName,
      });

      setIsScanningBiometric(false);
      if (result.success) {
        triggerVerificationFlow(targetUser);
      } else {
        setErrorMessage(
          'Biometric verification was cancelled. Sign in with your email and password instead.'
        );
      }
    } catch {
      setIsScanningBiometric(false);
      setErrorMessage(
        'Biometric authentication is unavailable on this device. Please use email and password.'
      );
    }
  };

  // 3. Email Verification
  const handleVerifyEmail = (e?: React.FormEvent, directCode?: string) => {
    if (e) e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const codeToVerify = (directCode ?? verificationCode).trim();
    if (!codeToVerify || codeToVerify.length !== 6) {
      setErrorMessage('Enter the 6-digit verification code.');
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
      setErrorMessage(
        result.error ||
          'Invalid verification code. Please check your inbox preview or request a new code.'
      );
    }
  };

  // 4. Resend Verification Code
  const handleResendCode = () => {
    if (resendCooldown > 0) return;
    setErrorMessage(null);
    const res = resendVerificationCode(email);
    if (res.success && res.code) {
      setSimulatedEmail({
        type: 'verification',
        to: email,
        code: res.code,
        title: 'New !health verification code',
        body: `Your updated 6-digit verification code is ${res.code}.`,
      });
      setSuccessMessage(`A fresh verification code was generated for ${email}.`);
      setResendCooldown(30);
    } else {
      setErrorMessage(res.error || 'Unable to resend verification code.');
    }
  };

  // 5. Password Reset Request (Step 1)
  const handleRequestPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!email.trim()) {
      setErrorMessage('Enter your registered email address.');
      return;
    }

    const status = await checkSupabaseBackendStatus();
    if (status.supabaseConfigured) {
      const sbReset = await supabaseRequestPasswordReset(email);
      if (sbReset.ok) {
        setSuccessMessage(
          sbReset.message || 'If an account exists for that email, a password reset link has been sent.'
        );
      } else {
        setErrorMessage(sbReset.error || 'Unable to send password reset email.');
      }
      return;
    }

    const res = requestPasswordReset(email);
    if (res.success && res.resetCode) {
      setSimulatedEmail({
        type: 'reset',
        to: email,
        code: res.resetCode,
        title: '!health password reset code',
        body: `Use code ${res.resetCode} to set a new password for ${email}.`,
      });
      setResetStep(2);
      setSuccessMessage(`Reset code sent to ${email}. Check the preview card below.`);
    } else {
      setErrorMessage(res.error || 'No account found with that email address.');
    }
  };

  // 6. Password Reset Execution (Step 2)
  const handleExecutePasswordReset = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (newPassword !== confirmNewPassword) {
      setErrorMessage('New passwords do not match.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMessage('New password must be at least 8 characters long.');
      return;
    }

    const res = resetPassword(email, resetCode, newPassword);
    if (res.success) {
      setSuccessMessage('Password updated. You can now sign in.');
      setPassword(newPassword);
      setNewPassword('');
      setConfirmNewPassword('');
      setResetCode('');
      setSimulatedEmail(null);
      window.setTimeout(() => {
        setAuthMode('login');
      }, 1100);
    } else {
      setErrorMessage(res.error || 'Invalid or expired reset code.');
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

  return (
    <div className="min-h-screen bg-[#040B13] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif] selection:bg-[#00A88F] selection:text-white">
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8 lg:p-12 relative overflow-hidden">
        {/* Soft Ambient Depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_22%_18%,rgba(0,168,143,0.14),transparent_65%),radial-gradient(ellipse_65%_55%_at_82%_85%,rgba(14,165,233,0.09),transparent_65%)]"
        />

        <AnimatePresence mode="wait">
          {/* 1. HELP & TUTORIAL VIEW */}
          {authMode === 'help' && (
            <motion.div
              key="help-view"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
              className="w-full max-w-5xl relative z-10"
            >
              <HelpTutorialSection
                onClose={() => switchMode('login')}
                onOpenAuthModal={(m) => {
                  const mapped = m === 'verify' ? 'verify-email' : m;
                  switchMode(mapped as TerminalAuthMode);
                }}
              />
            </motion.div>
          )}

          {/* 1b. PRIVACY & DATA GOVERNANCE CENTRE VIEW */}
          {authMode === 'privacy' && (
            <motion.div
              key="privacy-view"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
              className="w-full max-w-6xl relative z-10"
            >
              <PrivacyGovernanceCentre
                initialSlug={privacyTarget.slug}
                initialSection={privacyTarget.section || 'directory'}
                isAuthenticated={false}
                isSuperAdmin={false}
                variant="auth"
                onClose={() => switchMode('login')}
              />
            </motion.div>
          )}

          {/* 2. REGISTRATION VIEW */}
          {authMode === 'register' && (
            <motion.div
              key="register-view"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
              className="w-full max-w-[1080px] relative z-10 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 px-1">
                <div>
                  <h2 className="font-['Manrope'] text-2xl sm:text-3xl font-bold text-white tracking-tight">
                    Create your !health account
                  </h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Choose your clinical role and enroll verified credentials.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-xs font-medium text-teal-300 hover:text-teal-200 transition-colors cursor-pointer self-start sm:self-auto"
                >
                  Already registered? Sign in
                </button>
              </div>
              <div className="rounded-[28px] overflow-hidden">
                <SignUpPanel
                  onRegisterSuccess={(user, code) => {
                    onRegisterUser(user);
                    setEmail(user.email);
                    if (code) {
                      setSimulatedEmail({
                        type: 'verification',
                        to: user.email,
                        code,
                        title: 'Verify your !health account',
                        body: `Welcome to !health, ${user.fullName}. Enter code ${code} or click verify below to activate your workspace.`,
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
                  onSwitchToLogin={() => switchMode('login')}
                />
              </div>
            </motion.div>
          )}

          {/* 3. MINIMALIST BORDERLESS SPLIT-SCREEN AUTH GATEWAY */}
          {(authMode === 'login' ||
            authMode === 'verify-email' ||
            authMode === 'forgot-password') && (
            <motion.div
              key="auth-shell"
              initial={{ opacity: 0, y: 18, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.99 }}
              transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
              className="w-full max-w-[1080px] relative z-10 rounded-[28px] overflow-hidden bg-[#071625] shadow-[0_40px_100px_-30px_rgba(0,0,0,0.8)] grid grid-cols-1 lg:grid-cols-12 items-stretch"
            >
              {/* Left Animated Clinical Stage (borderless tonal shift) */}
              <div className="lg:col-span-6">
                <AuthMotionBackdrop heartRate={heartRate} mode={authMode} />
              </div>

              {/* Right Authentication Form Pane */}
              <div className="lg:col-span-6 p-8 sm:p-11 lg:p-12 flex flex-col justify-between bg-[#0A1E30]">
                <div className="space-y-7">
                  {/* Heading */}
                  <div className="space-y-2">
                    <h2 className="font-['Manrope'] text-[1.7rem] font-bold text-white tracking-tight leading-tight">
                      {authMode === 'login' && 'Sign in to your workspace'}
                      {authMode === 'verify-email' && 'Verify your email'}
                      {authMode === 'forgot-password' && 'Reset your password'}
                    </h2>
                    <p className="text-[13px] text-slate-400 leading-relaxed">
                      {authMode === 'login' &&
                        (isMobileOrTablet
                          ? 'Use your enrolled account or unlock with your device biometric.'
                          : 'Enter your enrolled clinical email and password to continue.')}
                      {authMode === 'verify-email' &&
                        `Enter the 6-digit code sent to ${email || 'your email'}.`}
                      {authMode === 'forgot-password' &&
                        (resetStep === 1
                          ? 'Enter your registered email to receive a 6-digit recovery code.'
                          : 'Enter the recovery code and choose a strong new password.')}
                    </p>
                  </div>

                  {/* Login Method Switcher — Biometrics ONLY on Mobile & Tablet */}
                  {authMode === 'login' && !isVerifying && isMobileOrTablet && (
                    <div className="relative grid grid-cols-2 p-1 rounded-2xl bg-[#05111D]">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('credentials');
                          setErrorMessage(null);
                        }}
                        className={`relative z-10 py-2.5 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
                          activeTab === 'credentials'
                            ? 'text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Email &amp; Password</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('biometric');
                          setErrorMessage(null);
                        }}
                        className={`relative z-10 py-2.5 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
                          activeTab === 'biometric'
                            ? 'text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Fingerprint className="w-3.5 h-3.5" />
                        <span>Biometrics</span>
                      </button>
                      <motion.div
                        layoutId="auth-method-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-y-1 w-[calc(50%-4px)] rounded-xl bg-[#00A88F]"
                        style={{ left: activeTab === 'credentials' ? 4 : 'calc(50%)' }}
                      />
                    </div>
                  )}

                  {/* Feedback Banners (tonal, no borders) */}
                  <AnimatePresence initial={false}>
                    {errorMessage && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18 }}
                        className="p-3.5 rounded-2xl bg-rose-500/12 text-rose-200 text-xs flex items-start gap-2.5"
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
                        className="p-3.5 rounded-2xl bg-emerald-500/12 text-emerald-200 text-xs flex items-start gap-2.5"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{successMessage}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Simulated Inbox Preview Card (Sandbox Preview Helper) */}
                  <AnimatePresence>
                    {simulatedEmail && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                        className="p-4 rounded-2xl bg-[#0E273D] space-y-3"
                      >
                        <div className="flex items-center justify-between text-[11px] text-teal-300">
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
                          <span className="px-3 py-1.5 rounded-xl bg-[#061422] font-mono text-sm font-bold tracking-widest text-teal-300 tabular-nums">
                            {simulatedEmail.code}
                          </span>
                          {simulatedEmail.type === 'verification' ? (
                            <button
                              type="button"
                              onClick={() => {
                                setVerificationCode(simulatedEmail.code);
                                handleVerifyEmail(undefined, simulatedEmail.code);
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-[#00A88F] hover:bg-[#00947d] text-white text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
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
                              className="px-3.5 py-1.5 rounded-xl bg-[#00A88F] hover:bg-[#00947d] text-white text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Use Code</span>
                            </button>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Active Form Body */}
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
                            className="absolute inset-0 rounded-full bg-[#00A88F]/20"
                            animate={{ scale: [1, 1.45], opacity: [0.65, 0] }}
                            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                          />
                          <div className="w-16 h-16 rounded-2xl bg-[#00A88F]/18 flex items-center justify-center text-teal-300">
                            {verificationStage === 'granted' ? (
                              <ShieldCheck className="w-8 h-8 text-emerald-400" />
                            ) : (
                              <Lock className="w-7 h-7 text-teal-300" />
                            )}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <h3 className="text-base font-bold text-white font-['Manrope']">
                            {verificationStage === 'granted'
                              ? 'Access granted'
                              : 'Verifying your session'}
                          </h3>
                          <p className="text-xs text-teal-300/90 font-mono">
                            {verificationStage === 'challenging' && 'Checking credential signature...'}
                            {verificationStage === 'hashing' && 'Confirming role clearance...'}
                            {verificationStage === 'exchanging' && 'Synchronizing workspace vault...'}
                            {verificationStage === 'granted' && 'Opening !health workspace'}
                          </p>
                        </div>

                        <div className="w-60 h-1 bg-[#061422] rounded-full overflow-hidden">
                          <motion.div
                            className="h-full bg-gradient-to-r from-[#00A88F] to-cyan-400"
                            initial={{ width: '0%' }}
                            animate={{ width: `${stageProgress}%` }}
                            transition={{ duration: 0.32, ease: EASE_OUT_EXPO }}
                          />
                        </div>
                      </motion.div>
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
                          <label className="text-xs font-medium text-slate-300">Account email</label>
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-4 py-3 bg-[#061422] rounded-2xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#00A88F]/60 transition"
                            required
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-slate-300">6-digit code</label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={verificationCode}
                            onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                            placeholder="000000"
                            className="w-full px-4 py-3.5 bg-[#061422] rounded-2xl text-center font-mono font-bold text-xl tracking-[0.35em] text-teal-300 focus:outline-none focus:ring-2 focus:ring-[#00A88F]/60 tabular-nums transition"
                            required
                          />
                          <p className="text-[11px] text-slate-400 text-center">
                            Use the code shown above, or sandbox code{' '}
                            <span className="font-mono text-slate-200">742918</span>.
                          </p>
                        </div>

                        <button
                          type="submit"
                          className="w-full py-3.5 bg-[#00A88F] hover:bg-[#00947d] text-white font-semibold text-sm rounded-2xl transition-colors cursor-pointer flex items-center justify-center gap-2"
                        >
                          <span>Verify Email</span>
                          <Check className="w-4 h-4" />
                        </button>

                        <div className="flex items-center justify-between text-xs text-slate-400 pt-2">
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
                            {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                          </button>
                          <button
                            type="button"
                            onClick={() => switchMode('login')}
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
                          <form onSubmit={handleRequestPasswordReset} className="space-y-4">
                            <div className="space-y-1.5">
                              <label className="text-xs font-medium text-slate-300">
                                Registered email
                              </label>
                              <div className="relative">
                                <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                                <input
                                  type="email"
                                  value={email}
                                  onChange={(e) => setEmail(e.target.value)}
                                  placeholder="name@hospital.org"
                                  className="w-full pl-11 pr-4 py-3 bg-[#061422] rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00A88F]/60 transition"
                                  required
                                />
                              </div>
                            </div>

                            <button
                              type="submit"
                              className="w-full py-3.5 bg-[#00A88F] hover:bg-[#00947d] text-white font-semibold text-sm rounded-2xl transition-colors cursor-pointer flex items-center justify-center gap-2"
                            >
                              <span>Send Recovery Code</span>
                              <ArrowRight className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => switchMode('login')}
                              className="w-full text-center text-xs text-slate-400 hover:text-white transition-colors cursor-pointer pt-1"
                            >
                              Back to sign in
                            </button>
                          </form>
                        ) : (
                          <form onSubmit={handleExecutePasswordReset} className="space-y-4">
                            <div className="space-y-1.5">
                              <label className="text-xs font-medium text-slate-300">
                                6-digit recovery code
                              </label>
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                value={resetCode}
                                onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ''))}
                                placeholder="000000"
                                className="w-full px-4 py-3 bg-[#061422] rounded-2xl text-center font-mono font-bold text-lg tracking-[0.35em] text-teal-300 focus:outline-none focus:ring-2 focus:ring-[#00A88F]/60 tabular-nums"
                                required
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label className="text-xs font-medium text-slate-300">
                                New password
                              </label>
                              <div className="relative">
                                <KeyRound className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                                <input
                                  type="password"
                                  value={newPassword}
                                  onChange={(e) => setNewPassword(e.target.value)}
                                  placeholder="Minimum 8 characters"
                                  className="w-full pl-11 pr-4 py-3 bg-[#061422] rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00A88F]/60"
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
                                className="w-full px-4 py-3 bg-[#061422] rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00A88F]/60"
                                required
                              />
                            </div>

                            {newPassword && (
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="text-slate-400">Password strength</span>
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
                                          : 'bg-[#061422]'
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
                                className="px-4 py-3 rounded-2xl bg-[#061422] hover:bg-slate-800 text-xs font-medium text-slate-300 transition-colors cursor-pointer"
                              >
                                Back
                              </button>
                              <button
                                type="submit"
                                className="flex-1 py-3 bg-[#00A88F] hover:bg-[#00947d] text-white font-semibold text-xs rounded-2xl transition-colors cursor-pointer flex items-center justify-center gap-2"
                              >
                                <span>Update Password</span>
                                <Check className="w-4 h-4" />
                              </button>
                            </div>
                          </form>
                        )}
                      </motion.div>
                    ) : !isMobileOrTablet || activeTab === 'credentials' ? (
                      <motion.form
                        key="credentials-form"
                        onSubmit={handleCredentialLogin}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 8 }}
                        transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                        className="space-y-4"
                      >
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-slate-300">
                            Account selector
                          </label>
                          <select
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              setPassword('HealthPass2026!');
                              setErrorMessage(null);
                            }}
                            className="w-full bg-[#061422] text-slate-200 text-xs py-3 px-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#00A88F]/60 cursor-pointer transition"
                          >
                            <option value="">Choose an enrolled role account</option>
                            {allUsers.map((u) => (
                              <option key={u.id} value={u.email}>
                                {u.fullName} ({u.role}) · {u.email}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-slate-300">
                            Email or license ID
                          </label>
                          <div className="relative">
                            <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                            <input
                              type="text"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="name@hospital.org"
                              autoComplete="username"
                              className="w-full pl-11 pr-4 py-3 bg-[#061422] rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00A88F]/60 transition"
                              required
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-medium text-slate-300">Password</label>
                            <button
                              type="button"
                              onClick={() => switchMode('forgot-password')}
                              className="text-xs text-teal-300 hover:text-teal-200 transition-colors cursor-pointer font-medium"
                            >
                              Forgot password?
                            </button>
                          </div>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                            <input
                              type={showPassword ? 'text' : 'password'}
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="Enter your password"
                              autoComplete="current-password"
                              className="w-full pl-11 pr-11 py-3 bg-[#061422] rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00A88F]/60 transition"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              className="absolute right-4 top-3.5 text-slate-400 hover:text-slate-200 cursor-pointer"
                            >
                              {showPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        <motion.button
                          type="submit"
                          whileTap={{ scale: 0.99 }}
                          className="w-full py-3.5 bg-[#00A88F] hover:bg-[#00947d] text-white font-semibold text-sm rounded-2xl transition-colors cursor-pointer flex items-center justify-center gap-2 mt-2 shadow-[0_14px_30px_-14px_rgba(0,168,143,0.75)]"
                        >
                          <span>Sign In</span>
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
                            className="absolute inset-0 rounded-full bg-[#00A88F]/18"
                            animate={
                              isScanningBiometric
                                ? { scale: [1, 1.35], opacity: [0.8, 0] }
                                : { scale: 1, opacity: 0.35 }
                            }
                            transition={{
                              duration: 1.2,
                              repeat: isScanningBiometric ? Infinity : 0,
                              ease: 'easeOut',
                            }}
                          />
                          <div className="relative w-20 h-20 rounded-2xl bg-[#061422] flex items-center justify-center overflow-hidden shadow-lg">
                            <Fingerprint className="w-10 h-10 text-teal-300" />
                            {isScanningBiometric && (
                              <motion.div
                                className="absolute inset-x-0 h-0.5 bg-teal-300 shadow-[0_0_12px_rgba(45,212,191,0.9)]"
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
                          <h3 className="text-sm font-semibold text-white font-['Manrope']">
                            Mobile device authenticator
                          </h3>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            {devicePlatformName ||
                              'Use Face ID, Touch ID, or your device fingerprint sensor.'}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={handleBiometricScan}
                          disabled={isScanningBiometric}
                          className="px-6 py-3 bg-[#00A88F] hover:bg-[#00947d] disabled:opacity-70 text-white font-semibold text-xs rounded-2xl transition-colors cursor-pointer flex items-center gap-2 shadow-[0_14px_30px_-14px_rgba(0,168,143,0.75)]"
                        >
                          <Fingerprint className="w-4 h-4" />
                          <span>
                            {isScanningBiometric
                              ? 'Verifying device...'
                              : 'Continue with Biometrics'}
                          </span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Minimal Footer Links */}
                <div className="mt-8 pt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="text-teal-300 hover:text-teal-200 font-medium transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <span>New to !health? Create account</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('help')}
                    className="text-slate-400 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Help &amp; FAQ</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      <PrivacyFooter
        variant="auth"
        onOpenPrivacy={(slug, section) => {
          setPrivacyTarget({ slug, section: section || 'directory' });
          switchMode('privacy');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
};
