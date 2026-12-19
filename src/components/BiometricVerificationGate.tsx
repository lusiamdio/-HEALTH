import React, { useState, useEffect } from 'react';
import {
  Fingerprint,
  Scan,
  ShieldCheck,
  CheckCircle2,
  Lock,
  KeyRound,
  AlertCircle,
  Eye,
  RefreshCw,
  ShieldAlert,
  Unlock,
} from 'lucide-react';

interface BiometricVerificationGateProps {
  patientName: string;
  nationalHealthId: string;
  onAuthenticated: () => void;
  isAuthenticated: boolean;
  onLock: () => void;
  sensitiveCategoryCount?: number;
  children: React.ReactNode;
}

export const BiometricVerificationGate: React.FC<BiometricVerificationGateProps> = ({
  patientName,
  nationalHealthId,
  onAuthenticated,
  isAuthenticated,
  onLock,
  sensitiveCategoryCount = 4,
  children,
}) => {
  const [scanType, setScanType] = useState<'fingerprint' | 'facial'>('fingerprint');
  const [scanStatus, setScanStatus] = useState<'idle' | 'scanning' | 'verifying' | 'granted'>('idle');
  const [scanProgress, setScanProgress] = useState(0);
  const [activeStepText, setActiveStepText] = useState('Ready for biometric capture');
  const [showPinBackup, setShowPinBackup] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const startScan = () => {
    if (scanStatus !== 'idle') return;

    setScanStatus('scanning');
    setScanProgress(10);
    setActiveStepText(
      scanType === 'fingerprint'
        ? 'Acquiring epidermal ridge contours...'
        : 'Detecting 68 facial landmarks & iris geometry...'
    );

    const timer1 = setTimeout(() => {
      setScanProgress(45);
      setScanStatus('verifying');
      setActiveStepText('Matching minutiae points with Sovereign Health HSM...');
    }, 850);

    const timer2 = setTimeout(() => {
      setScanProgress(85);
      setActiveStepText('Validating cryptographic DHIS2 key signature...');
    }, 1600);

    const timer3 = setTimeout(() => {
      setScanProgress(100);
      setScanStatus('granted');
      setActiveStepText('Identity Verified • Decrypting Clinical Enclave...');
    }, 2200);

    const timer4 = setTimeout(() => {
      onAuthenticated();
      setScanStatus('idle');
      setScanProgress(0);
    }, 2800);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === '2026' || pinInput.length === 4) {
      setScanStatus('granted');
      setActiveStepText('Passcode verified! Decrypting records...');
      setTimeout(() => {
        onAuthenticated();
        setShowPinBackup(false);
        setPinInput('');
        setScanStatus('idle');
      }, 700);
    } else {
      setPinError('Invalid emergency PIN. Use demo code 2026');
    }
  };

  // If already authenticated, display the unlocked children with an encrypted security header banner
  if (isAuthenticated) {
    return (
      <div className="space-y-4 animate-in fade-in duration-300">
        <div className="p-3.5 bg-emerald-50 border border-emerald-300/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-emerald-950 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-emerald-900">
                  Biometric Enclave Unlocked
                </span>
                <span className="px-2 py-0.2 rounded text-[10px] bg-emerald-200/80 text-emerald-800 font-mono font-bold uppercase">
                  AES-256 Decrypted
                </span>
              </div>
              <span className="text-[11px] text-emerald-700">
                Authorized for <strong>{patientName}</strong> ({nationalHealthId}) • Active secure session
              </span>
            </div>
          </div>

          <button
            onClick={onLock}
            className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-[11px] font-bold self-start sm:self-auto flex items-center gap-1.5 transition shadow-xs active:scale-95"
          >
            <Lock className="w-3 h-3" />
            <span>Lock Sensitive Records</span>
          </button>
        </div>

        {children}
      </div>
    );
  }

  // Locked Barrier Gate
  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm text-center max-w-2xl mx-auto space-y-6">
      {/* Top Badge */}
      <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-teal-50 text-[#00A88F] text-[11px] font-bold border border-teal-200/80">
        <ShieldCheck className="w-3.5 h-3.5" />
        <span>Africa CDC Health Sovereignty & Biometric Privacy Gate</span>
      </div>

      {/* Main Visual Scanner Box */}
      <div className="space-y-3">
        <div
          onClick={startScan}
          className={`relative w-32 h-32 mx-auto rounded-3xl border-2 flex flex-col items-center justify-center cursor-pointer transition select-none group shadow-inner ${
            scanStatus === 'granted'
              ? 'border-emerald-500 bg-emerald-950/20 shadow-emerald-500/30'
              : scanStatus === 'scanning' || scanStatus === 'verifying'
              ? 'border-teal-500 bg-teal-950/20 shadow-teal-500/30'
              : 'border-slate-300 hover:border-[#00A88F] bg-slate-900'
          }`}
        >
          {/* Concentric scanning radar waves */}
          {(scanStatus === 'scanning' || scanStatus === 'verifying') && (
            <>
              <div className="absolute inset-0 rounded-3xl border border-teal-400 animate-ping opacity-60 pointer-events-none" />
              <div className="absolute inset-x-2 h-1 bg-gradient-to-r from-transparent via-teal-300 to-transparent shadow-[0_0_12px_#2dd4bf] animate-bounce pointer-events-none" />
            </>
          )}

          {scanStatus === 'granted' ? (
            <CheckCircle2 className="w-16 h-16 text-emerald-400 animate-in zoom-in-75 duration-300" />
          ) : scanType === 'fingerprint' ? (
            <Fingerprint
              className={`w-14 h-14 transition-colors ${
                scanStatus !== 'idle'
                  ? 'text-teal-300 animate-pulse'
                  : 'text-slate-300 group-hover:text-teal-400'
              }`}
            />
          ) : (
            <div className="relative">
              <Scan
                className={`w-14 h-14 transition-colors ${
                  scanStatus !== 'idle'
                    ? 'text-teal-300 animate-pulse'
                    : 'text-slate-300 group-hover:text-teal-400'
                }`}
              />
              <Eye className="w-6 h-6 text-teal-400 absolute inset-0 m-auto opacity-80" />
            </div>
          )}

          <span className="text-[10px] font-mono text-teal-300/80 mt-1">
            {scanStatus === 'idle' ? 'Click to Scan' : `${scanProgress}%`}
          </span>
        </div>

        <div className="space-y-1">
          <h3 className="text-xl font-black text-slate-900 font-['Manrope']">
            Biometric Identification Required
          </h3>
          <p className="text-xs text-slate-600 max-w-lg mx-auto leading-relaxed">
            Sensitive longitudinal health records (immunization history, HIV/viral markers, hospital discharges, and diagnostic lab assays) are cryptographically locked.
          </p>
          <p className="text-[11px] font-mono font-semibold text-[#00A88F]">
            {activeStepText}
          </p>
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      {!showPinBackup && (
        <div className="flex justify-center">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-bold">
            <button
              onClick={() => {
                setScanType('fingerprint');
                setScanStatus('idle');
              }}
              disabled={scanStatus !== 'idle'}
              className={`px-4 py-2 rounded-lg flex items-center gap-1.5 transition ${
                scanType === 'fingerprint'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Fingerprint className="w-4 h-4 text-[#00A88F]" />
              <span>Fingerprint Scanner</span>
            </button>

            <button
              onClick={() => {
                setScanType('facial');
                setScanStatus('idle');
              }}
              disabled={scanStatus !== 'idle'}
              className={`px-4 py-2 rounded-lg flex items-center gap-1.5 transition ${
                scanType === 'facial'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Scan className="w-4 h-4 text-blue-600" />
              <span>Facial Recognition ID</span>
            </button>
          </div>
        </div>
      )}

      {/* Interactive Progress Bar */}
      {scanStatus !== 'idle' && (
        <div className="max-w-md mx-auto space-y-1.5">
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                scanStatus === 'granted' ? 'bg-emerald-500' : 'bg-[#00A88F]'
              }`}
              style={{ width: `${scanProgress}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-slate-500 font-mono">
            <span>Cryptographic Attestation</span>
            <span>{scanProgress}%</span>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {!showPinBackup ? (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={startScan}
            disabled={scanStatus !== 'idle'}
            className="w-full sm:w-auto px-6 py-3 bg-[#00A88F] hover:bg-[#008f7a] disabled:bg-slate-300 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center justify-center gap-2 active:scale-98"
          >
            <Fingerprint className="w-4 h-4 text-emerald-200" />
            <span>
              {scanType === 'fingerprint' ? 'Simulate Fingerprint Scan' : 'Simulate Face Recognition'}
            </span>
          </button>

          <button
            onClick={() => setShowPinBackup(true)}
            className="w-full sm:w-auto px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5"
          >
            <KeyRound className="w-3.5 h-3.5 text-slate-500" />
            <span>Use Backup PIN Code</span>
          </button>
        </div>
      ) : (
        /* PIN Backup Form */
        <form onSubmit={handlePinSubmit} className="max-w-xs mx-auto space-y-3 py-2">
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-800">Enter Clinical Access PIN</span>
            <p className="text-[11px] text-slate-500">Demo Code: <strong className="text-teal-700">2026</strong></p>
          </div>

          <input
            type="password"
            maxLength={4}
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value);
              setPinError(null);
            }}
            placeholder="••••"
            className="w-full text-center tracking-[1em] text-2xl font-mono py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#00A88F]"
          />

          {pinError && (
            <p className="text-xs text-rose-600 flex items-center justify-center gap-1">
              <AlertCircle className="w-3 h-3" />
              <span>{pinError}</span>
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowPinBackup(false)}
              className="flex-1 py-2 rounded-xl text-xs font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2 bg-[#00A88F] text-white rounded-xl text-xs font-bold hover:bg-[#008f7a]"
            >
              Unlock
            </button>
          </div>
        </form>
      )}

      {/* Blurred Preview of Sensitive Records */}
      <div className="pt-4 border-t border-slate-100 text-left space-y-2">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <span>Protected Clinical Records Enclave ({sensitiveCategoryCount} Encounters Locked):</span>
          <span className="flex items-center gap-1 text-slate-400">
            <Lock className="w-3 h-3" />
            <span>Encrypted At Rest</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 opacity-50 filter blur-[1.5px] select-none pointer-events-none">
          <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
            <span className="text-[10px] font-mono text-teal-600">2026-03-01 • Primary Care</span>
            <p className="text-xs font-bold text-slate-800">Kibera Health Center Visit</p>
            <p className="text-[10px] text-slate-500">Blood Pressure: 132/86 • Dr. Simao</p>
          </div>
          <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
            <span className="text-[10px] font-mono text-teal-600">2026-02-14 • Diagnostics</span>
            <p className="text-xs font-bold text-slate-800">Complete Metabolic Panel</p>
            <p className="text-[10px] text-slate-500">eGFR: 88 • HbA1c: 5.6%</p>
          </div>
        </div>
      </div>
    </div>
  );
};
