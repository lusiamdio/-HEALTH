import React, { useState, useEffect } from 'react';
import {
  Shield,
  Lock,
  Mail,
  Fingerprint,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  RefreshCw,
  KeyRound,
  Sparkles,
  User,
  Building2,
  Check,
  X,
  Send,
  HelpCircle,
  ExternalLink,
} from 'lucide-react';
import { UserAccount, registerUser, verifyEmail, resendVerificationCode, authenticateWithCredentials, requestPasswordReset, resetPassword, loadAllUserAccounts } from '../../data/userProfileStore';
import { UserRole, AfricanLanguage } from '../../types';
import { COUNTRIES_CONFIG, AFRICAN_LANGUAGES } from '../../data/mockData';

export type AuthMode = 'login' | 'register' | 'verify-email' | 'forgot-password';

interface UserAuthSystemModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: AuthMode;
  onLoginSuccess: (user: UserAccount) => void;
  onRegisterSuccess?: (user: UserAccount) => void;
  prefilledEmail?: string;
}

export const UserAuthSystemModal: React.FC<UserAuthSystemModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'login',
  onLoginSuccess,
  onRegisterSuccess,
  prefilledEmail = '',
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);

  // Form Fields
  const [email, setEmail] = useState(prefilledEmail);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('doctor');
  const [countryCode, setCountryCode] = useState('KE');
  const [facility, setFacility] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [language, setLanguage] = useState<AfricanLanguage>('en');

  // Verification & Reset states
  const [verificationCode, setVerificationCode] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetStep, setResetStep] = useState<1 | 2>(1);

  // Simulated Email Notification Drawer / Toast
  const [simulatedEmail, setSimulatedEmail] = useState<{
    type: 'verification' | 'reset';
    to: string;
    code: string;
    title: string;
    body: string;
  } | null>(null);

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    setMode(initialMode);
    if (prefilledEmail) setEmail(prefilledEmail);
  }, [initialMode, prefilledEmail, isOpen]);

  useEffect(() => {
    let timer: any;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  if (!isOpen) return null;

  // Password strength calculation
  const getPasswordStrength = (pwd: string) => {
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
    if (/\d/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
    return score;
  };

  const passwordScore = getPasswordStrength(password || newPassword);

  // 1. Handle Registration Submit
  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter both passwords.');
      return;
    }

    if (passwordScore < 2) {
      setErrorMessage('Please create a stronger password (minimum 8 characters with letters and numbers).');
      return;
    }

    setIsLoading(true);

    const countryObj = COUNTRIES_CONFIG.find((c) => c.code === countryCode) || COUNTRIES_CONFIG[0];

    const result = registerUser({
      fullName,
      email,
      password,
      role: selectedRole,
      countryCode,
      countryName: countryObj.name,
      healthFacility: facility,
      nationalHealthIdOrLicense: licenseNumber,
      language,
    });

    setIsLoading(false);

    if (result.success && result.verificationCode) {
      setSimulatedEmail({
        type: 'verification',
        to: email,
        code: result.verificationCode,
        title: 'Verify your !HEALTH Sovereign Identity',
        body: `Welcome to !HEALTH, ${fullName}. Please enter code ${result.verificationCode} or click the 1-click verify button below to verify your clinical identity.`,
      });
      setSuccessMessage(`Account created! A 6-digit verification code has been dispatched to ${email}.`);
      setMode('verify-email');
      setResendCooldown(30);
    } else {
      setErrorMessage(result.error || 'Failed to register account.');
    }
  };

  // 2. Handle Email Verification
  const handleVerifyEmail = (e?: React.FormEvent, directCode?: string) => {
    if (e) e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const codeToVerify = directCode || verificationCode;
    if (!codeToVerify) {
      setErrorMessage('Please enter the 6-digit verification code.');
      return;
    }

    setIsLoading(true);
    const result = verifyEmail(email, codeToVerify);
    setIsLoading(false);

    if (result.success && result.user) {
      setSuccessMessage('Email verified successfully! Verified Sovereign Identity badge unlocked.');
      setSimulatedEmail(null);
      setTimeout(() => {
        onLoginSuccess(result.user!);
        onClose();
      }, 1200);
    } else {
      setErrorMessage(result.error || 'Invalid verification code. Please check your simulated inbox.');
    }
  };

  // 3. Handle Resend Verification Code
  const handleResendCode = () => {
    if (resendCooldown > 0) return;
    setErrorMessage(null);
    const res = resendVerificationCode(email);
    if (res.success && res.code) {
      setSimulatedEmail({
        type: 'verification',
        to: email,
        code: res.code,
        title: 'New Verification Code - !HEALTH Identity',
        body: `Your new 6-digit verification code is: ${res.code}. Valid for 24 hours.`,
      });
      setSuccessMessage(`New code sent to ${email}. Check your simulated inbox preview below.`);
      setResendCooldown(30);
    } else {
      setErrorMessage(res.error || 'Failed to resend code.');
    }
  };

  // 4. Handle Login
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsLoading(true);

    const result = authenticateWithCredentials(email, password);
    setIsLoading(false);

    if (result.success && result.user) {
      if (result.requiresEmailVerification) {
        // Prompt for verification
        setErrorMessage('This account requires email verification. Please verify your email below.');
        // Generate a new code for convenience
        const res = resendVerificationCode(email);
        if (res.code) {
          setSimulatedEmail({
            type: 'verification',
            to: email,
            code: res.code,
            title: 'Verify your !HEALTH Sovereign Identity',
            body: `Your account requires email verification. Your 6-digit verification code is ${res.code}.`,
          });
        }
        setMode('verify-email');
        return;
      }

      setSuccessMessage('Clinical Clearance Granted. Launching workspace...');
      setTimeout(() => {
        onLoginSuccess(result.user!);
        onClose();
      }, 800);
    } else {
      setErrorMessage(result.error || 'Invalid email or password.');
    }
  };

  // 5. Handle Password Reset Request (Step 1)
  const handleRequestPasswordReset = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!email) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    setIsLoading(true);
    const res = requestPasswordReset(email);
    setIsLoading(false);

    if (res.success && res.resetCode) {
      setSimulatedEmail({
        type: 'reset',
        to: email,
        code: res.resetCode,
        title: '!HEALTH Password Reset Authorization',
        body: `A password reset request was initiated for ${email}. Use code ${res.resetCode} to establish a new password.`,
      });
      setResetStep(2);
      setSuccessMessage(`Reset code dispatched to ${email}. Check the simulated email preview below.`);
    } else {
      setErrorMessage(res.error || 'No account found with this email address.');
    }
  };

  // 6. Handle Password Reset Execution (Step 2)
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

    setIsLoading(true);
    const res = resetPassword(email, resetCode, newPassword);
    setIsLoading(false);

    if (res.success) {
      setSuccessMessage('Password reset successfully! You can now log in with your new password.');
      setPassword(newPassword);
      setSimulatedEmail(null);
      setTimeout(() => {
        setMode('login');
      }, 1500);
    } else {
      setErrorMessage(res.error || 'Invalid or expired reset code.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto text-slate-900">
        {/* Top Gradient Ribbon */}
        <div className="h-2 bg-gradient-to-r from-[#00A88F] via-teal-400 to-emerald-500" />

        {/* Modal Header */}
        <div className="p-5 sm:p-6 bg-[#071A2B] text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00A88F] to-teal-700 flex items-center justify-center text-white font-black font-['Manrope'] text-sm shadow-md">
              !H
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-['Manrope'] font-black text-lg text-white tracking-tight">
                  <span className="text-[#00A88F]">!</span>Health Authentication Gate
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-teal-950 text-teal-300 border border-teal-500/30">
                  AAL3 SECURE
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                {mode === 'login' && 'Sign in to access your sovereign clinical workspace'}
                {mode === 'register' && 'Register a new clinical role with verified credentials'}
                {mode === 'verify-email' && 'Verify your sovereign email with 6-digit cryptographic code'}
                {mode === 'forgot-password' && 'Self-service clinical credential recovery'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMessage(null);
            }}
            className={`flex-1 py-3 text-center transition cursor-pointer flex items-center justify-center gap-1.5 ${
              mode === 'login'
                ? 'bg-white text-slate-900 border-b-2 border-[#00A88F] shadow-2xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Lock className="w-3.5 h-3.5 text-[#00A88F]" />
            <span>Sign In</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMessage(null);
            }}
            className={`flex-1 py-3 text-center transition cursor-pointer flex items-center justify-center gap-1.5 ${
              mode === 'register'
                ? 'bg-white text-slate-900 border-b-2 border-[#00A88F] shadow-2xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5 text-teal-600" />
            <span>Register</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('verify-email');
              setErrorMessage(null);
            }}
            className={`flex-1 py-3 text-center transition cursor-pointer flex items-center justify-center gap-1.5 ${
              mode === 'verify-email'
                ? 'bg-white text-slate-900 border-b-2 border-[#00A88F] shadow-2xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Verify Email</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('forgot-password');
              setErrorMessage(null);
            }}
            className={`flex-1 py-3 text-center transition cursor-pointer flex items-center justify-center gap-1.5 ${
              mode === 'forgot-password'
                ? 'bg-white text-slate-900 border-b-2 border-[#00A88F] shadow-2xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
            <span>Reset Password</span>
          </button>
        </div>

        {/* Notifications: Error / Success */}
        <div className="p-5 sm:p-6 space-y-4">
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* SIMULATED INBOX PREVIEW WIDGET */}
          {simulatedEmail && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 shadow-2xs space-y-2.5 animate-in slide-in-from-top-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-teal-900 border-b border-teal-200/60 pb-1.5">
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#00A88F]" />
                  <span>SIMULATED EMAIL DISPATCH PREVIEW</span>
                </span>
                <span className="font-mono text-[10px] bg-white px-2 py-0.5 rounded text-teal-800 border border-teal-200">
                  Inbox for {simulatedEmail.to}
                </span>
              </div>
              <div className="text-xs text-slate-800 space-y-1">
                <p className="font-bold text-slate-900">{simulatedEmail.title}</p>
                <p className="text-[11px] text-slate-600">{simulatedEmail.body}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg border border-teal-300 font-mono font-bold text-sm text-[#00A88F]">
                  <span>Code:</span>
                  <span className="tracking-widest">{simulatedEmail.code}</span>
                </div>
                {simulatedEmail.type === 'verification' && (
                  <button
                    type="button"
                    onClick={() => {
                      setVerificationCode(simulatedEmail.code);
                      handleVerifyEmail(undefined, simulatedEmail.code);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-bold transition cursor-pointer shadow-2xs flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>1-Click Verify Email</span>
                  </button>
                )}
                {simulatedEmail.type === 'reset' && (
                  <button
                    type="button"
                    onClick={() => {
                      setResetCode(simulatedEmail.code);
                      setResetStep(2);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-bold transition cursor-pointer shadow-2xs flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Apply Code & Set New Password</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 1. LOGIN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4 animate-in fade-in duration-150">
              {/* Quick Account Switcher for Testing */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500 block">
                  Quick Enrolled Account Selector:
                </label>
                <select
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setPassword('HealthPass2026!');
                  }}
                  className="w-full bg-white text-slate-800 text-xs py-2 px-3 rounded-lg border border-slate-300 focus:outline-none focus:border-[#00A88F] cursor-pointer"
                >
                  <option value="">-- Choose an enrolled account to autofill credentials --</option>
                  {loadAllUserAccounts().map((u) => (
                    <option key={u.id} value={u.email}>
                      {u.fullName} — {u.role.toUpperCase()} ({u.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@organization.org"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:border-[#00A88F]"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={() => setMode('forgot-password')}
                    className="text-[11px] text-[#00A88F] hover:underline font-semibold cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter clinical passphrase..."
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:border-[#00A88F]"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-[#00A88F] hover:bg-[#008f7a] text-white font-extrabold text-xs rounded-xl shadow-md transition active:scale-98 cursor-pointer flex items-center justify-center gap-2"
              >
                <span>{isLoading ? 'Verifying Credentials...' : 'Sign In to !HEALTH'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-2 text-center text-xs text-slate-500">
                <span>Need a specialized role account? </span>
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="font-bold text-[#00A88F] hover:underline cursor-pointer"
                >
                  Register here
                </button>
              </div>
            </form>
          )}

          {/* 2. REGISTRATION FORM */}
          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Full Legal Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Dr. Simao Lusimadio"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:border-[#00A88F]"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Professional Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="doctor@hospital.org"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:border-[#00A88F]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Clinical Role Clearance</label>
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00A88F] cursor-pointer"
                  >
                    <option value="doctor">Doctor / Clinician (L3)</option>
                    <option value="patient">Patient & Family (L1)</option>
                    <option value="chw">Community Health Worker (L2)</option>
                    <option value="pharmacist">Pharmacist & Cold-Chain (L2)</option>
                    <option value="lab">Diagnostic Laboratory (L2)</option>
                    <option value="government">National Command Center (L4)</option>
                    <option value="researcher">Health Data Lab (L3)</option>
                    <option value="admin">Super Admin & AI Ethics (L5)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Country Jurisdiction</label>
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#00A88F] cursor-pointer"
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
                  <label className="text-xs font-bold text-slate-700">Health Facility / Unit</label>
                  <input
                    type="text"
                    value={facility}
                    onChange={(e) => setFacility(e.target.value)}
                    placeholder="e.g. Kenyatta National Referral Hospital"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-[#00A88F]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">License / Health ID</label>
                  <input
                    type="text"
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder="e.g. MED-KE-84920-C"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-[#00A88F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Password (Min 8 chars)</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create secure passphrase..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:border-[#00A88F]"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Confirm Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:border-[#00A88F]"
                    required
                  />
                </div>
              </div>

              {/* Password strength indicator */}
              {password && (
                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between text-[10px] font-bold">
                    <span className="text-slate-500">Security Grade:</span>
                    <span className={passwordScore === 4 ? 'text-emerald-700' : passwordScore >= 2 ? 'text-amber-600' : 'text-rose-600'}>
                      {passwordScore === 4 ? 'Sovereign Cryptographic Grade' : passwordScore >= 2 ? 'Clinical Standard' : 'Requires Strengthening'}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 h-1.5 w-full">
                    <div className={`rounded-full transition-all ${passwordScore >= 1 ? 'bg-rose-500' : 'bg-slate-200'}`} />
                    <div className={`rounded-full transition-all ${passwordScore >= 2 ? 'bg-amber-500' : 'bg-slate-200'}`} />
                    <div className={`rounded-full transition-all ${passwordScore >= 3 ? 'bg-teal-500' : 'bg-slate-200'}`} />
                    <div className={`rounded-full transition-all ${passwordScore >= 4 ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-[#00A88F] hover:bg-[#008f7a] text-white font-extrabold text-xs rounded-xl shadow-md transition active:scale-98 cursor-pointer flex items-center justify-center gap-2 mt-2"
              >
                <span>{isLoading ? 'Creating Sovereign Record...' : 'Complete Registration & Verify Email'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center text-xs text-slate-500">
                <span>Already registered? </span>
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="font-bold text-[#00A88F] hover:underline cursor-pointer"
                >
                  Sign in to your account
                </button>
              </div>
            </form>
          )}

          {/* 3. EMAIL VERIFICATION FORM */}
          {mode === 'verify-email' && (
            <form onSubmit={handleVerifyEmail} className="space-y-4 animate-in fade-in duration-150">
              <div className="text-center space-y-1 pb-1">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 text-[#00A88F] flex items-center justify-center mx-auto border border-teal-200">
                  <Mail className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                  Verify Your Clinical Email
                </h3>
                <p className="text-xs text-slate-500">
                  Enter the 6-digit verification code sent to <strong>{email || 'your email'}</strong>
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Account Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@organization.org"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:border-[#00A88F]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">6-Digit Verification Code</label>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={6}
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="e.g. 742918"
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-300 bg-slate-50 text-center font-mono font-bold text-lg tracking-widest text-slate-900 focus:outline-none focus:border-[#00A88F] focus:bg-white"
                    required
                  />
                </div>
                <p className="text-[11px] text-slate-500 text-center">
                  Tip: Check the simulated email dispatch preview above or use universal code <strong>742918</strong>.
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-[#00A88F] hover:bg-[#008f7a] text-white font-extrabold text-xs rounded-xl shadow-md transition active:scale-98 cursor-pointer flex items-center justify-center gap-2"
              >
                <span>{isLoading ? 'Verifying Code...' : 'Verify & Unlock Clinical Workspace'}</span>
                <Check className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={resendCooldown > 0}
                  className={`font-semibold cursor-pointer ${
                    resendCooldown > 0 ? 'text-slate-400' : 'text-[#00A88F] hover:underline'
                  }`}
                >
                  {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend verification code'}
                </button>

                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
                >
                  Back to Login
                </button>
              </div>
            </form>
          )}

          {/* 4. PASSWORD RESET FORM */}
          {mode === 'forgot-password' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="text-center space-y-1 pb-1">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
                  <KeyRound className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                  {resetStep === 1 ? 'Recover Clinical Access' : 'Set New Password'}
                </h3>
                <p className="text-xs text-slate-500">
                  {resetStep === 1
                    ? 'Enter your registered email to receive a 6-digit recovery code'
                    : `Enter the reset code sent to ${email} and choose a new passphrase`}
                </p>
              </div>

              {resetStep === 1 ? (
                <form onSubmit={handleRequestPasswordReset} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Account Email Address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="doctor@hospital.org"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:border-[#00A88F]"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 bg-[#00A88F] hover:bg-[#008f7a] text-white font-extrabold text-xs rounded-xl shadow-md transition active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>{isLoading ? 'Sending Reset Code...' : 'Request Password Reset Code'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="text-center text-xs text-slate-500 pt-1">
                    <button
                      type="button"
                      onClick={() => setMode('login')}
                      className="font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
                    >
                      Remembered your password? Back to Login
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleExecutePasswordReset} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">6-Digit Reset Code</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="e.g. 882244"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-center font-mono font-bold text-base tracking-widest text-slate-900 focus:outline-none focus:border-[#00A88F] focus:bg-white"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">New Password (Min 8 chars)</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Create new passphrase..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:border-[#00A88F]"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Confirm New Password</label>
                    <input
                      type="password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Re-enter new passphrase..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:border-[#00A88F]"
                      required
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setResetStep(1)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="flex-1 py-2.5 bg-[#00A88F] hover:bg-[#008f7a] text-white font-extrabold text-xs rounded-xl shadow-md transition active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>{isLoading ? 'Updating Passphrase...' : 'Update Password & Sign In'}</span>
                      <Check className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
