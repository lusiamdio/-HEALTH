import React from 'react';
import {
  ShieldAlert,
  ArrowLeft,
  Lock,
} from 'lucide-react';
import { useIsMobileOrTablet } from '../utils/device';

interface BiometricAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  patientName: string;
  nationalHealthId: string;
}

/**
 * Fail-closed biometric verification notice.
 * Simulated timer animations and browser-local PIN storage have been removed so
 * sensitive patient actions cannot proceed without verified server-side passkey attestation.
 */
export const BiometricAuthModal: React.FC<BiometricAuthModalProps> = ({
  isOpen,
  onClose,
  patientName,
  nationalHealthId,
}) => {
  const isMobileOrTablet = useIsMobileOrTablet();

  if (!isOpen || !isMobileOrTablet) return null;

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-6 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
      <div className="max-w-xl mx-auto space-y-6">
        <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 flex items-center justify-between shadow-xl">
          <button
            onClick={onClose}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm"
          >
            <ArrowLeft className="w-4 h-4 text-teal-400" />
            <span>Back to Workspace</span>
          </button>
          <span className="text-xs font-bold text-white uppercase tracking-wider">
            Security Verification
          </span>
        </div>

        <div className="bg-[#071A2B] text-white w-full rounded-3xl shadow-2xl overflow-hidden relative">
          <div className="h-1.5 bg-gradient-to-r from-[#00A88F] via-teal-400 to-amber-400" />
          <div className="p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white font-['Manrope']">
                  Passkey Verification Not Yet Enabled
                </h3>
                <p className="text-[11px] text-slate-400">
                  {patientName} · <span className="font-mono text-teal-300">{nationalHealthId}</span>
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900/80 p-4 space-y-2 text-xs text-slate-300 leading-relaxed">
              <p>
                Hardware biometric verification and backup PIN unlock have been disabled until
                server-side FIDO2 credential enrollment and cryptographic signature verification are
                configured.
              </p>
              <p className="text-slate-400">
                No local passcode is saved on this device, and unverified scans cannot unlock
                protected records.
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-teal-400" />
                <span>Fail-closed protection active</span>
              </span>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-bold rounded-xl transition cursor-pointer"
              >
                Return
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
