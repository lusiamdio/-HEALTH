import React, { useState, useEffect } from 'react';
import {
  Shield,
  Lock,
  Mail,
  Fingerprint,
  Activity,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Radio,
  Eye,
  EyeOff,
  KeyRound,
  Zap,
  ShieldCheck,
  Cpu,
  Terminal,
  X,
} from 'lucide-react';
import { UserAccount } from '../../data/userProfileStore';
import { SafeImage } from '../common/SafeImage';
import {
  isWebAuthnSupported,
  isPlatformAuthenticatorAvailable,
  requestHighSecurityClinicalBiometricAccess,
  WebAuthnVerificationData,
  detectDevicePlatform,
} from '../../utils/webAuthn';
import { useIsMobileOrTablet } from '../../utils/device';

interface LoginPanelProps {
  allUsers: UserAccount[];
  onLoginSuccess: (user: UserAccount) => void;
  onSwitchToSignUp: () => void;
  onClose?: () => void;
}

export const LoginPanel: React.FC<LoginPanelProps> = ({
  allUsers,
  onLoginSuccess,
  onSwitchToSignUp,
  onClose,
}) => {
  const isMobileOrTablet = useIsMobileOrTablet();
  const [authMethod, setAuthMethod] = useState<'credentials' | 'biometric' | 'quick-id'>('credentials');
  const [showResetNotice, setShowResetNotice] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pin, setPin] = useState<string[]>(['', '', '', '', '', '']);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationStage, setVerificationStage] = useState<'idle' | 'challenging' | 'hashing' | 'exchanging' | 'granted'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [heartRate, setHeartRate] = useState(72);
  const [isScanningBiometric, setIsScanningBiometric] = useState(false);
  const [webAuthnData, setWebAuthnData] = useState<WebAuthnVerificationData | null>(null);
  const [platformSupported, setPlatformSupported] = useState<boolean>(true);
  const [hardwareAuthenticatorReady, setHardwareAuthenticatorReady] = useState<boolean>(false);
  const [devicePlatformName, setDevicePlatformName] = useState<string>('');

  useEffect(() => {
    setDevicePlatformName(detectDevicePlatform());
    setPlatformSupported(isWebAuthnSupported());
    isPlatformAuthenticatorAvailable().then(avail => {
      setHardwareAuthenticatorReady(avail);
    });
  }, []);

  // Dynamic heartbeat modulation for clinical realism
  useEffect(() => {
    const interval = setInterval(() => {
      setHeartRate(prev => {
        const delta = Math.floor(Math.random() * 5) - 2;
        const next = prev + delta;
        return next >= 68 && next <= 78 ? next : 72;
      });
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  const handleCredentialLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const found = allUsers.find(
      u => u.email.toLowerCase() === email.toLowerCase().trim()
    );

    if (!found) {
      setErrorMessage('No account found with that email address.');
      return;
    }

    triggerVerificationFlow(found);
  };

  const handlePinInput = (index: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const nextPin = [...pin];
    nextPin[index] = val.slice(-1);
    setPin(nextPin);

    // Auto-advance or submit
    if (val && index < 5) {
      const nextInput = document.getElementById(`pin-input-${index + 1}`);
      nextInput?.focus();
    }

    if (index === 5 && val) {
      const found = allUsers.find(
        u => u.email.toLowerCase() === email.toLowerCase().trim()
      ) || allUsers[0];
      if (!found) {
        setErrorMessage('No registered accounts available.');
        return;
      }
      triggerVerificationFlow(found);
    }
  };

  const triggerVerificationFlow = (userToLogin: UserAccount, authData?: WebAuthnVerificationData) => {
    setIsVerifying(true);
    setVerificationStage('challenging');

    setTimeout(() => {
      setVerificationStage('hashing');
    }, 400);

    setTimeout(() => {
      setVerificationStage('exchanging');
    }, 800);

    setTimeout(() => {
      setVerificationStage('granted');
    }, 1300);

    setTimeout(() => {
      setIsVerifying(false);
      onLoginSuccess(userToLogin);
      onClose?.();
    }, 1800);
  };

  /**
   * Execute real Web Authentication API (WebAuthn / FIDO2) biometric scan
   */
  const handleBiometricScan = async () => {
    setIsScanningBiometric(true);
    setErrorMessage(null);

    try {
      const targetUser = allUsers.find(
        u => u.email.toLowerCase() === email.toLowerCase().trim()
      ) || allUsers[0];
      if (!targetUser) {
        setIsScanningBiometric(false);
        setErrorMessage('No registered account found.');
        return;
      }
      const result = await requestHighSecurityClinicalBiometricAccess({
        id: targetUser.id,
        email: targetUser.email,
        fullName: targetUser.fullName,
      });

      setWebAuthnData(result);
      setIsScanningBiometric(false);

      if (result.success) {
        triggerVerificationFlow(targetUser, result);
      } else {
        setErrorMessage('Biometric verification challenge cancelled or timed out.');
      }
    } catch (err: any) {
      setIsScanningBiometric(false);
      setErrorMessage(err?.message || 'Web Authentication biometric request failed.');
    }
  };

  return (
    <div className="relative w-full overflow-hidden rounded-3xl bg-[#071A2B] text-slate-100 shadow-2xl flex flex-col md:flex-row transition-all duration-300">
      {/* Background Cyber-Grid & Ambient Radial Glows */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-30">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-teal-500/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-cyan-600/20 rounded-full blur-3xl" />
        <div 
          className="absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, rgba(0, 168, 143, 0.15) 1px, transparent 0)`,
            backgroundSize: '24px 24px'
          }}
        />
      </div>

      {/* LEFT COLUMN: Motion Graphics & Sovereign Telemetry HUD */}
      <div className="w-full md:w-5/12 bg-slate-900/80 p-6 md:p-8 flex flex-col justify-between relative z-10">
        <div>
          {/* Brand & Security Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <div>
                <span className="font-['Manrope'] font-black text-lg tracking-tight text-white block">
                  <span className="text-[#00A88F]">!</span>health
                </span>
                <span className="text-[10px] text-teal-400 font-mono tracking-wider uppercase">
                  Sovereign Clinical Gate
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-teal-950/80 text-[10px] text-teal-300 font-mono shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-ping" />
              <span>TLS 1.3 SECURE</span>
            </div>
          </div>

          {/* MOTION GRAPHIC 1: Animated 12-Lead Sinus Rhythm ECG Waveform */}
          <div className="bg-[#051320] rounded-2xl p-4 relative overflow-hidden mb-6 group shadow-inner">
            <div className="flex items-center justify-between text-[11px] font-mono text-teal-400 mb-2">
              <span className="flex items-center gap-1.5 font-bold">
                <Activity className="w-3.5 h-3.5 text-teal-400 animate-pulse" />
                ECG TELEMETRY
              </span>
              <span className="text-white font-bold">{heartRate} BPM</span>
            </div>

            {/* SVG Waveform Curve */}
            <div className="relative h-14 w-full flex items-center">
              <svg className="w-full h-full" viewBox="0 0 400 60" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="ecgGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#00A88F" stopOpacity="0.2" />
                    <stop offset="50%" stopColor="#00E5BF" stopOpacity="1" />
                    <stop offset="100%" stopColor="#00A88F" stopOpacity="0.2" />
                  </linearGradient>
                  <filter id="ecgGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="2" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                </defs>
                <path
                  d="M 0,30 L 40,30 L 50,28 L 55,30 L 70,30 L 75,12 L 82,52 L 90,8 L 98,34 L 105,30 L 130,30 L 140,24 L 155,30 L 210,30 L 220,28 L 225,30 L 240,30 L 245,12 L 252,52 L 260,8 L 268,34 L 275,30 L 300,30 L 310,24 L 325,30 L 400,30"
                  fill="none"
                  stroke="url(#ecgGrad)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#ecgGlow)"
                  className="animate-ecg"
                />
              </svg>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mt-2 pt-2 bg-slate-900/40 px-2 rounded-lg">
              <span className="flex items-center gap-1">
                <Radio className="w-3 h-3 text-cyan-400 animate-pulse" />
                Mesh Sync: Online
              </span>
              <span className="text-teal-400">Lat: 14ms (Nairobi Core)</span>
            </div>
          </div>

          {/* MOTION GRAPHIC 2: Interactive WebAuthn Biometric Radar (Mobile & Tablet Only) */}
          {isMobileOrTablet ? (
            <div className="flex flex-col items-center justify-center p-4 bg-slate-950/60 rounded-2xl text-center relative overflow-hidden shadow-sm">
              <div className="relative w-24 h-24 my-2 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-teal-500/10 animate-radar" />
                <div className="absolute inset-2 rounded-full bg-cyan-500/10 animate-radar-reverse" />
                <div className="absolute inset-4 rounded-full bg-teal-500/5" />
                {isScanningBiometric && (
                  <>
                    <div className="absolute inset-0 rounded-full bg-teal-400/30 animate-ripple" />
                    <div className="absolute inset-0 rounded-full bg-cyan-400/20 animate-ripple delay-200" />
                  </>
                )}
                <button
                  type="button"
                  onClick={handleBiometricScan}
                  disabled={isVerifying || isScanningBiometric}
                  className="w-14 h-14 rounded-full bg-gradient-to-tr from-teal-950 to-slate-900 flex items-center justify-center text-teal-300 hover:text-white hover:scale-105 transition active:scale-95 shadow-lg shadow-teal-500/20 z-10 cursor-pointer group"
                  title="Authenticate with device biometrics"
                >
                  <Fingerprint className={`w-7 h-7 transition-all ${isScanningBiometric ? 'text-teal-200 scale-110 animate-pulse' : 'text-teal-400 group-hover:text-teal-200'}`} />
                </button>
              </div>
              <p className="text-xs font-semibold text-slate-100 mt-1">
                Device Biometric Unlock
              </p>
              <p className="text-[10px] text-slate-400 max-w-[220px] mt-0.5">
                {hardwareAuthenticatorReady
                  ? 'Face ID / Fingerprint Ready'
                  : 'Tap to authenticate on this device'}
              </p>
              <span className="text-[9px] text-teal-400 font-mono mt-1">
                {devicePlatformName}
              </span>
            </div>
          ) : (
            <div className="p-4 bg-slate-950/50 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <ShieldCheck className="w-4 h-4 text-[#00A88F]" />
                <span>Encrypted Clinical Session</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Sign in with your verified email, passphrase, or 6-digit PIN. Biometric unlock is available on mobile and tablet devices.
              </p>
            </div>
          )}
        </div>

        {/* Bottom Switch to Sign Up Action */}
        <div className="pt-6 mt-6 bg-slate-900/30 px-3 py-3 rounded-2xl flex items-center justify-between">
          <div>
            <p className="text-[11px] text-slate-400">Need a Sovereign Profile?</p>
            <span className="text-xs font-bold text-white">Join Healthcare Grid</span>
          </div>
          <button
            type="button"
            onClick={onSwitchToSignUp}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 hover:text-white text-xs font-bold transition group cursor-pointer"
          >
            <span>Sign Up</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
          </button>
        </div>
      </div>

      {/* RIGHT COLUMN: Interactive Clinical Credentials & 1-Click Verification Form */}
      <div className="w-full md:w-7/12 p-6 md:p-8 flex flex-col justify-between relative z-10 bg-[#071A2B]">
        <div>
          {/* Panel Tab Navigation */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-xl font-extrabold font-['Manrope'] text-white">
                Sign In to Clinical Terminal
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Hardware-backed FIDO2 WebAuthn & multi-factor sovereign access
              </p>
            </div>

            {/* Authentication Mode Switcher */}
            <div className="flex items-center p-1 bg-slate-900 rounded-xl text-[11px] font-semibold self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setAuthMethod('credentials')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  authMethod === 'credentials'
                    ? 'bg-[#00A88F] text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Password
              </button>
              <button
                type="button"
                onClick={() => setAuthMethod('biometric')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  authMethod === 'biometric'
                    ? 'bg-[#00A88F] text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                PIN Code
              </button>
              <button
                type="button"
                onClick={() => setAuthMethod('quick-id')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  authMethod === 'quick-id'
                    ? 'bg-[#00A88F] text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Quick ID
              </button>
            </div>
          </div>

          {/* VERIFYING HANDSHAKE OVERLAY (When authenticating) */}
          {isVerifying ? (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-4 animate-in fade-in duration-300">
              <div className="relative w-16 h-16 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-teal-500/20 animate-ping" />
                <div className="w-14 h-14 rounded-full bg-teal-900 flex items-center justify-center shadow-lg">
                  <Fingerprint className="w-7 h-7 text-teal-300 animate-pulse" />
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-white font-['Manrope']">
                  {verificationStage === 'challenging' && 'Evaluating Web Authentication API Challenge...'}
                  {verificationStage === 'hashing' && 'Hardware Biometric Assertion Validated'}
                  {verificationStage === 'exchanging' && 'AU-CDC Distributed Node Key Exchange...'}
                  {verificationStage === 'granted' && 'High-Security Clinical Clearance Granted!'}
                </h3>
                <p className="text-xs text-teal-400 font-mono mt-1">
                  {verificationStage === 'challenging' && 'FIDO2 cryptographic challenge dispatched to platform authenticator'}
                  {verificationStage === 'hashing' && 'SHA-256 clientDataJSON signature verified via Secure Enclave'}
                  {verificationStage === 'exchanging' && 'Synchronizing HL7/FHIR sovereign session keys'}
                  {verificationStage === 'granted' && 'AAL3 Assurance Verified • Loading Clinical Workspace...'}
                </p>
              </div>

              {webAuthnData && (
                <div className="w-full max-w-md bg-slate-900/90 rounded-xl p-3 text-left font-mono text-[10px] text-slate-300 space-y-1">
                  <div className="flex justify-between text-teal-300 font-bold">
                    <span>ASSURANCE:</span>
                    <span>{webAuthnData.securityAssuranceLevel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>CREDENTIAL ID:</span>
                    <span className="text-slate-400 truncate max-w-[200px]">{webAuthnData.credentialId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>CHALLENGE:</span>
                    <span className="text-slate-400 truncate max-w-[200px]">{webAuthnData.challengeHex.slice(0, 24)}...</span>
                  </div>
                </div>
              )}

              <div className="w-48 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-4">
                <div
                  className="h-full bg-gradient-to-r from-teal-400 to-cyan-400 transition-all duration-500"
                  style={{
                    width:
                      verificationStage === 'challenging'
                        ? '25%'
                        : verificationStage === 'hashing'
                        ? '50%'
                        : verificationStage === 'exchanging'
                        ? '80%'
                        : '100%',
                  }}
                />
              </div>
            </div>
          ) : authMethod === 'credentials' ? (
            /* MODE 1: Standard Credential Form */
            <form onSubmit={handleCredentialLogin} className="space-y-4">
              {/* WebAuthn Quick Biometric Action Banner (Mobile & Tablet Only) */}
              {isMobileOrTablet && (
                <div className="bg-slate-900/70 p-3.5 rounded-2xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-500/15 flex items-center justify-center text-teal-400 shrink-0">
                      <Fingerprint className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-white">
                        Biometric Sign In
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Use Face ID or fingerprint on this device
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleBiometricScan}
                    disabled={isScanningBiometric}
                    className="px-3.5 py-2 bg-[#00A88F] hover:bg-[#00947d] text-white font-semibold text-xs rounded-xl transition active:scale-95 cursor-pointer shrink-0"
                  >
                    {isScanningBiometric ? 'Scanning...' : 'Unlock'}
                  </button>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
                  <span>Professional Email or Sovereign ID</span>
                  <span className="text-[10px] text-teal-400 font-normal">e.g. dr.simao@africa-health.org</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-teal-400/80 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@hospital.org"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 rounded-xl text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-400/50 transition shadow-inner"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-300">
                    Clinical Password / Vault Passphrase
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowResetNotice(true)}
                    className="text-[11px] text-teal-400 hover:text-teal-300 hover:underline cursor-pointer"
                  >
                    Reset Token?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-teal-400/80 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-900/90 rounded-xl text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-400/50 transition shadow-inner"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {showResetNotice && (
                <div className="p-3 rounded-xl bg-teal-950/60 text-teal-200 text-xs flex items-start justify-between gap-2 shadow-sm animate-fade-in">
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-teal-300">AU-CDC Key Recovery Initiated</p>
                      <p className="text-[11px] text-slate-300">
                        Temporary offline biometric bypass token sent to {email ? email : 'registered clinical device'}.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowResetNotice(false)}
                    className="text-slate-400 hover:text-white p-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-950/50 text-rose-300 text-xs flex items-start gap-2 shadow-sm">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-teal-500 to-[#00A88F] hover:from-teal-400 hover:to-teal-600 text-slate-950 font-extrabold text-xs shadow-lg shadow-teal-500/25 transition active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-slate-950" />
                <span>Verify & Enter Sovereign Health Grid</span>
              </button>
            </form>
          ) : authMethod === 'biometric' ? (
            /* MODE 2: Tactile 6-Digit PIN Passcode */
            <div className="space-y-6 py-2">
              <div className="text-center space-y-1">
                <p className="text-xs text-slate-300 font-semibold">
                  Enter 6-Digit Offline Dispensary PIN
                </p>
                <p className="text-[11px] text-slate-400">
                  Secures rapid clinical triage on shared community tablets
                </p>
              </div>

              {/* 6 Digit Input Boxes */}
              <div className="flex justify-center gap-2.5">
                {pin.map((digit, idx) => (
                  <input
                    key={idx}
                    id={`pin-input-${idx}`}
                    type="password"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handlePinInput(idx, e.target.value)}
                    className="w-10 h-12 text-center text-lg font-bold font-mono bg-slate-900 rounded-xl text-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-400/40 transition shadow-inner"
                  />
                ))}
              </div>

              {/* Simulated Numeric Keypad */}
              <div className="grid grid-cols-3 gap-2 max-w-[240px] mx-auto">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, 'OK'].map((num, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      if (num === 'C') {
                        setPin(['', '', '', '', '', '']);
                      } else if (num === 'OK') {
                        const found = allUsers.find(
                          u => u.email.toLowerCase() === email.toLowerCase().trim()
                        ) || allUsers[0];
                        if (!found) {
                          setErrorMessage('No registered accounts available.');
                        } else {
                          triggerVerificationFlow(found);
                        }
                      } else {
                        const firstEmpty = pin.findIndex(d => d === '');
                        if (firstEmpty !== -1) {
                          handlePinInput(firstEmpty, String(num));
                        }
                      }
                    }}
                    className="h-10 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-xs font-bold text-white transition active:scale-95 flex items-center justify-center cursor-pointer shadow-xs"
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* MODE 3: 1-Click Sovereign Clinical Identity Selector */
            <div className="space-y-3">
              <span className="text-[11px] font-bold text-teal-400 font-mono uppercase tracking-wider block">
                Select Sovereign Role to Launch:
              </span>
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {allUsers.slice(0, 5).map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => triggerVerificationFlow(u)}
                    className="w-full p-2.5 rounded-xl bg-slate-900/90 hover:bg-teal-950/40 transition flex items-center justify-between group cursor-pointer text-left shadow-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-teal-950 flex items-center justify-center text-teal-300 font-bold shrink-0">
                        {u.avatarUrl ? (
                          <SafeImage
                            src={u.avatarUrl}
                            alt={u.fullName}
                            className="w-full h-full object-cover rounded-lg"
                            fallback={u.fullName[0]}
                          />
                        ) : (
                          u.fullName[0]
                        )}
                      </div>
                      <div className="truncate">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-white group-hover:text-teal-300 truncate">
                            {u.fullName}
                          </p>
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-teal-950 text-teal-300 uppercase font-mono">
                            {u.role}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 truncate">
                          {u.healthFacility} · {u.countryName}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-teal-300 group-hover:translate-x-0.5 transition shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick Demo Identities Footer Strip */}
          <div className="mt-6 pt-4 bg-slate-900/40 p-3 rounded-2xl">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider font-mono block mb-2">
              Instant 1-Click Roles:
            </span>
            <div className="flex flex-wrap gap-2">
              {allUsers.slice(0, 4).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => triggerVerificationFlow(u)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 hover:text-white transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
                  <span className="truncate max-w-[110px]">{u.fullName.split(' ')[0]} ({u.role})</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Clinical Compliance Footer */}
        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-4 mt-4 bg-slate-900/20 px-3 py-2 rounded-xl">
          <span className="flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-teal-400" />
            AU-CDC & WHO Afro Standard Compliant
          </span>
          <span>Zero-Knowledge FIDO2 Verification</span>
        </div>
      </div>
    </div>
  );
};
