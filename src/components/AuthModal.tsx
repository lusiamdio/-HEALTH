import React from 'react';
import { ArrowLeft, Shield, LogIn, UserPlus, Fingerprint, Lock } from 'lucide-react';
import { UserAccount } from '../data/userProfileStore';
import { LoginPanel } from './auth/LoginPanel';
import { SignUpPanel } from './auth/SignUpPanel';
import { useIsMobileOrTablet } from '../utils/device';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'login' | 'register';
  onSwitchMode: (mode: 'login' | 'register') => void;
  onLoginSuccess: (user: UserAccount) => void;
  allUsers: UserAccount[];
  onRegisterUser: (newUser: UserAccount) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  mode,
  onSwitchMode,
  onLoginSuccess,
  allUsers,
  onRegisterUser,
}) => {
  const isMobileOrTablet = useIsMobileOrTablet();
  if (!isOpen) return null;

  const handleRegisterSuccess = (newUser: UserAccount) => {
    onRegisterUser(newUser);
    onLoginSuccess(newUser);
  };

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-6 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Webpage Navigation Bar */}
        <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm"
              title="Return to the clinical dashboard"
            >
              <ArrowLeft className="w-4 h-4 text-teal-400" />
              <span>Back to Workspace</span>
            </button>
            <div className="h-5 w-px bg-slate-700/60 hidden sm:block" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-white">
                  {isMobileOrTablet
                    ? 'Clinical Authentication & Biometric Portal'
                    : 'Clinical Authentication Portal'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                {isMobileOrTablet
                  ? 'Secure clinical access, mobile biometrics & identity registration'
                  : 'Secure clinical access & identity registration'}
              </p>
            </div>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center bg-slate-950/70 p-1 rounded-xl self-start sm:self-auto">
            <button
              type="button"
              onClick={() => onSwitchMode('login')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#00A88F] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {isMobileOrTablet ? (
                <Fingerprint className="w-3.5 h-3.5" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
              <span>Clinical Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('register')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-md'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 text-[#00A88F]" />
              <span>Sovereign Sign Up</span>
            </button>
          </div>
        </div>

        {/* Webpage Content Container */}
        <div className="w-full shadow-2xl rounded-3xl overflow-hidden">
          {mode === 'login' ? (
            <LoginPanel
              allUsers={allUsers}
              onLoginSuccess={onLoginSuccess}
              onSwitchToSignUp={() => onSwitchMode('register')}
              onClose={onClose}
            />
          ) : (
            <SignUpPanel
              onRegisterSuccess={handleRegisterSuccess}
              onSwitchToLogin={() => onSwitchMode('login')}
              onClose={onClose}
            />
          )}
        </div>
      </div>
    </div>
  );
};
