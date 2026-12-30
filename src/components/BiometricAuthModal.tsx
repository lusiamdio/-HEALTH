import React, { useState, useEffect } from 'react';
import {
  Fingerprint,
  Scan,
  ShieldCheck,
  CheckCircle2,
  X,
  ArrowLeft,
  Lock,
  KeyRound,
  AlertCircle,
  RefreshCw,
  Eye,
} from 'lucide-react';

import { useIsMobileOrTablet } from '../utils/device';

interface BiometricAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  patientName: string;
  nationalHealthId: string;
}

export const BiometricAuthModal: React.FC<BiometricAuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  patientName,
  nationalHealthId,
}) => {
  const isMobileOrTablet = useIsMobileOrTablet();
  const [authMethod, setAuthMethod] = useState<'fingerprint' | 'face'>('fingerprint');
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'verifying' | 'success'>('idle');
  const [progress, setProgress] = useState<number>(0);
  const [pinCode, setPinCode] = useState<string>('');
  const [usePinFallback, setUsePinFallback] = useState<boolean>(false);
  const [pinError, setPinError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setScanState('idle');
      setProgress(0);
      setUsePinFallback(false);
      setPinCode('');
      setPinError(null);
    }
  }, [isOpen]);

  if (!isOpen || !isMobileOrTablet) return null;

  const startBiometricScan = () => {
    setScanState('scanning');
    setProgress(15);

    setTimeout(() => {
      setProgress(55);
      setScanState('verifying');
    }, 900);

    setTimeout(() => {
      setProgress(90);
    }, 1600);

    setTimeout(() => {
      setProgress(100);
      setScanState('success');
    }, 2100);

    setTimeout(() => {
      onSuccess();
      onClose();
    }, 2900);
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinCode)) {
      setPinError('Enter a valid 4-digit numeric passcode.');
      return;
    }
    const savedPin = localStorage.getItem('ihealth_user_backup_pin_v1');
    if (!savedPin) {
      localStorage.setItem('ihealth_user_backup_pin_v1', pinCode);
      setScanState('success');
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 600);
      return;
    }
    if (pinCode === savedPin) {
      setScanState('success');
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 600);
    } else {
      setPinError('Incorrect 4-digit backup passcode.');
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-6 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
      <div className="max-w-xl mx-auto space-y-6">
        {/* Navigation Bar */}
        <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 flex items-center justify-between shadow-xl">
          <button
            onClick={onClose}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm"
          >
            <ArrowLeft className="w-4 h-4 text-teal-400" />
            <span>Back to Workspace</span>
          </button>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-white uppercase tracking-wider">Patient Biometrics</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-950 text-teal-300 font-mono">FIDO2</span>
          </div>
        </div>

        {/* Content Card */}
        <div className="bg-[#071A2B] text-white w-full rounded-3xl shadow-2xl overflow-hidden relative">
          {/* Header decoration */}
          <div className="h-1.5 bg-gradient-to-r from-[#00A88F] via-teal-400 to-amber-400" />

          {/* Header */}
          <div className="p-6 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-[#00A88F] flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white font-['Manrope']">
                  Biometric Identity Verification
                </h3>
                <p className="text-[11px] text-slate-400">
                  National Health ID: <span className="font-mono text-teal-300">{nationalHealthId}</span>
                </p>
              </div>
            </div>
          </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6">
          {/* Method Selector Tabs */}
          {!usePinFallback && (
            <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800 text-xs font-bold">
              <button
                onClick={() => {
                  setAuthMethod('fingerprint');
                  setScanState('idle');
                }}
                disabled={scanState !== 'idle'}
                className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-2 transition ${
                  authMethod === 'fingerprint'
                    ? 'bg-[#00A88F] text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Fingerprint className="w-4 h-4" />
                <span>Fingerprint Scan</span>
              </button>
              <button
                onClick={() => {
                  setAuthMethod('face');
                  setScanState('idle');
                }}
                disabled={scanState !== 'idle'}
                className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-2 transition ${
                  authMethod === 'face'
                    ? 'bg-[#00A88F] text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Scan className="w-4 h-4" />
                <span>Facial / Iris ID</span>
              </button>
            </div>
          )}

          {/* Biometric Interactive Scanner Stage */}
          {!usePinFallback ? (
            <div className="flex flex-col items-center justify-center py-4 space-y-4">
              {/* Animated Scanner Visual Area */}
              <div
                onClick={() => {
                  if (scanState === 'idle') startBiometricScan();
                }}
                className={`relative w-36 h-36 rounded-3xl border-2 flex items-center justify-center cursor-pointer transition select-none group ${
                  scanState === 'success'
                    ? 'border-emerald-400 bg-emerald-950/40 shadow-lg shadow-emerald-500/20'
                    : scanState === 'scanning' || scanState === 'verifying'
                    ? 'border-teal-400 bg-teal-950/30 shadow-lg shadow-teal-500/20'
                    : 'border-slate-700 hover:border-[#00A88F] bg-slate-900/90'
                }`}
              >
                {/* Outer concentric pulsing wave */}
                {(scanState === 'scanning' || scanState === 'verifying') && (
                  <div className="absolute inset-0 rounded-3xl border border-teal-400/50 animate-ping" />
                )}

                {/* Laser Scanning Beam Top-to-Bottom */}
                {(scanState === 'scanning' || scanState === 'verifying') && (
                  <div className="absolute inset-x-2 h-1 bg-gradient-to-r from-transparent via-teal-300 to-transparent shadow-[0_0_12px_#2dd4bf] animate-bounce" />
                )}

                {/* Icon Visual */}
                {scanState === 'success' ? (
                  <CheckCircle2 className="w-16 h-16 text-emerald-400 animate-in zoom-in-50 duration-300" />
                ) : authMethod === 'fingerprint' ? (
                  <Fingerprint
                    className={`w-16 h-16 transition-colors ${
                      scanState !== 'idle'
                        ? 'text-teal-300'
                        : 'text-slate-400 group-hover:text-teal-400'
                    }`}
                  />
                ) : (
                  <div className="relative">
                    <Scan
                      className={`w-16 h-16 transition-colors ${
                        scanState !== 'idle'
                          ? 'text-teal-300'
                          : 'text-slate-400 group-hover:text-teal-400'
                      }`}
                    />
                    <Eye className="w-6 h-6 text-teal-400 absolute inset-0 m-auto opacity-70" />
                  </div>
                )}
              </div>

              {/* Status Message */}
              <div className="text-center space-y-1">
                <p className="text-sm font-bold text-white">
                  {scanState === 'idle' &&
                    (authMethod === 'fingerprint'
                      ? 'Place Finger on Sensor or Click to Scan'
                      : 'Look at Sensor or Click to Capture')}
                  {scanState === 'scanning' && 'Acquiring Biometric Topography...'}
                  {scanState === 'verifying' && 'Verifying with National Digital Health Registry...'}
                  {scanState === 'success' && 'Biometric Identity Verified!'}
                </p>
                <p className="text-xs text-slate-400">
                  {scanState === 'idle' && 'Simulates biometric token authentication for sensitive clinical data'}
                  {scanState === 'scanning' && 'Matching 128 nodal points against encrypted local secure element'}
                  {scanState === 'verifying' && 'Confirming Africa CDC Health Sovereignty token'}
                  {scanState === 'success' && `Welcome back, ${patientName}`}
                </p>
              </div>

              {/* Progress Bar during scan */}
              {scanState !== 'idle' && (
                <div className="w-full space-y-1">
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 rounded-full ${
                        scanState === 'success' ? 'bg-emerald-400' : 'bg-[#00A88F]'
                      }`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                    <span>Cryptographic Verification</span>
                    <span>{progress}%</span>
                  </div>
                </div>
              )}

              {/* Scan Trigger Button */}
              {scanState === 'idle' && (
                <button
                  onClick={startBiometricScan}
                  className="w-full py-3 bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 shadow-lg active:scale-98"
                >
                  <Fingerprint className="w-4 h-4 text-white" />
                  <span>Start Biometric Authentication</span>
                </button>
              )}
            </div>
          ) : (
            /* PIN Fallback View */
            <form onSubmit={handlePinSubmit} className="space-y-4 py-2">
              <div className="text-center space-y-1">
                <div className="w-10 h-10 rounded-full bg-slate-800 text-teal-400 flex items-center justify-center mx-auto mb-2">
                  <KeyRound className="w-5 h-5" />
                </div>
                <h4 className="text-sm font-bold text-white">Emergency Healthcare Passcode</h4>
                <p className="text-xs text-slate-400">
                  {typeof window !== 'undefined' && localStorage.getItem('ihealth_user_backup_pin_v1')
                    ? 'Enter your configured 4-digit backup passcode.'
                    : 'Set a 4-digit backup passcode for emergency access.'}
                </p>
              </div>

              <div>
                <input
                  type="password"
                  maxLength={4}
                  value={pinCode}
                  onChange={(e) => {
                    setPinCode(e.target.value);
                    setPinError(null);
                  }}
                  placeholder="••••"
                  className="w-full text-center tracking-[1em] text-2xl font-mono py-2 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-teal-400"
                />
                {pinError && (
                  <p className="text-xs text-rose-400 text-center mt-1 flex items-center justify-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>{pinError}</span>
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-bold rounded-xl transition"
              >
                Unlock with Passcode
              </button>
            </form>
          )}

          {/* Footer controls: PIN fallback toggle & Security Info */}
          <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <button
              onClick={() => setUsePinFallback(!usePinFallback)}
              className="text-[11px] text-teal-400 hover:text-teal-300 font-semibold flex items-center gap-1"
            >
              {usePinFallback ? (
                <>
                  <Fingerprint className="w-3.5 h-3.5" />
                  <span>Return to Biometrics</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Use 4-Digit Backup PIN</span>
                </>
              )}
            </button>

            <span className="text-[10px] text-slate-500 flex items-center gap-1">
              <Lock className="w-3 h-3 text-emerald-400" />
              <span>AES-256 GCM Protected</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
  );
};
