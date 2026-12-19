import React, { useState } from 'react';
import {
  X,
  User,
  Shield,
  Award,
  BookOpen,
  Settings,
  Flame,
  Plus,
  Trash2,
  CheckCircle2,
  LogOut,
  UserPlus,
  RefreshCw,
  ArrowLeft,
  Heart,
  Stethoscope,
  Users,
  Eye,
  Pill,
  Building2,
  FileSpreadsheet,
  Lock,
  Wifi,
  Radio,
  Volume2,
  Globe,
  Tag,
  Share2,
  Mail,
  KeyRound,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { UserAccount, UserNote, UserProfileSettings } from '../data/userProfileStore';
import { UserRole, AfricanLanguage } from '../types';
import { AFRICAN_LANGUAGES } from '../data/mockData';
import { SafeImage } from './common/SafeImage';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount;
  isSuperAdmin?: boolean;
  allUsers: UserAccount[];
  onUpdateUser: (updated: UserAccount) => void;
  onSwitchUser: (userId: string) => void;
  onOpenCreateAccount: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
  onOpenAuthModal?: (mode: 'login' | 'register' | 'verify-email' | 'forgot-password', prefilledEmail?: string) => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  isSuperAdmin = false,
  allUsers,
  onUpdateUser,
  onSwitchUser,
  onOpenCreateAccount,
  onOpenLogin,
  onLogout,
  onOpenAuthModal,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'notes' | 'gamification' | 'bookmarks' | 'settings'>('overview');

  // Edit Profile form state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState(currentUser.fullName);
  const [editBio, setEditBio] = useState(currentUser.bio || '');
  const [editFacility, setEditFacility] = useState(currentUser.healthFacility);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // New Note state
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteCategory, setNoteCategory] = useState<'clinical' | 'field' | 'research' | 'personal'>('clinical');
  const [noteContent, setNoteContent] = useState('');
  const [noteTags, setNoteTags] = useState('');

  // Settings State
  const [localSettings, setLocalSettings] = useState<UserProfileSettings>(currentUser.settings);

  if (!isOpen) return null;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: UserAccount = {
      ...currentUser,
      fullName: editName,
      bio: editBio,
      healthFacility: editFacility,
    };
    onUpdateUser(updated);
    setIsEditingProfile(false);
    setSaveSuccessMsg('Profile updated successfully');
    setTimeout(() => setSaveSuccessMsg(null), 2500);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: UserAccount = {
      ...currentUser,
      settings: localSettings,
    };
    onUpdateUser(updated);
    setSaveSuccessMsg('Preferences & settings saved to browser storage');
    setTimeout(() => setSaveSuccessMsg(null), 2500);
  };

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;

    const newNote: UserNote = {
      id: `note-${Date.now()}`,
      title: noteTitle,
      category: noteCategory,
      content: noteContent,
      createdAt: new Date().toLocaleString(),
      tags: noteTags
        ? noteTags.split(',').map((t) => t.trim()).filter(Boolean)
        : ['General'],
    };

    const updated: UserAccount = {
      ...currentUser,
      createdNotes: [newNote, ...currentUser.createdNotes],
      gamification: {
        ...currentUser.gamification,
        currentXp: currentUser.gamification.currentXp + 25,
      },
    };

    onUpdateUser(updated);
    setNoteTitle('');
    setNoteContent('');
    setNoteTags('');
    setIsAddingNote(false);
    setSaveSuccessMsg('Note saved! (+25 XP earned)');
    setTimeout(() => setSaveSuccessMsg(null), 2500);
  };

  const handleDeleteNote = (noteId: string) => {
    const updated: UserAccount = {
      ...currentUser,
      createdNotes: currentUser.createdNotes.filter((n) => n.id !== noteId),
    };
    onUpdateUser(updated);
  };

  const roleIcons: Record<UserRole, React.ReactNode> = {
    patient: <Heart className="w-3.5 h-3.5 text-rose-500" />,
    doctor: <Stethoscope className="w-3.5 h-3.5 text-teal-600" />,
    chw: <Users className="w-3.5 h-3.5 text-emerald-600" />,
    pharmacist: <Pill className="w-3.5 h-3.5 text-amber-600" />,
    lab: <Eye className="w-3.5 h-3.5 text-cyan-600" />,
    government: <Building2 className="w-3.5 h-3.5 text-blue-600" />,
    researcher: <FileSpreadsheet className="w-3.5 h-3.5 text-purple-600" />,
    admin: <Shield className="w-3.5 h-3.5 text-slate-700" />,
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
              title="Return to clinical workspace"
            >
              <ArrowLeft className="w-4 h-4 text-teal-400" />
              <span>Back to Workspace</span>
            </button>
            <div className="h-5 w-px bg-slate-700/60 hidden sm:block" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white uppercase tracking-wider">Sovereign Profile & Vault</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-950 text-teal-300 font-mono">ENCRYPTED</span>
              </div>
              <p className="text-[11px] text-slate-400">Clinical identity, health notes, offline credentials & settings</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onLogout}
              className="px-3 py-1.5 text-xs text-rose-300 hover:text-white bg-rose-950/60 hover:bg-rose-900 rounded-xl font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>

        {/* Main Profile Card Shell */}
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col">
          {/* Header Profile Banner */}
          <div className="bg-gradient-to-r from-[#071A2B] via-[#0B253D] to-[#00A88F]/80 text-white p-6 sm:p-8 relative">

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            {/* Avatar */}
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-white/10 border-2 border-white/40 overflow-hidden flex items-center justify-center shadow-lg">
                {currentUser.avatarUrl ? (
                  <SafeImage
                    src={currentUser.avatarUrl}
                    alt={currentUser.fullName}
                    className="w-full h-full object-cover"
                    fallback={<User className="w-8 h-8 text-teal-300" />}
                  />
                ) : (
                  <User className="w-8 h-8 text-teal-300" />
                )}
              </div>
              <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-[#071A2B] flex items-center justify-center text-[10px]"><CheckCircle2 className="w-3 h-3 text-white" /></span>
            </div>

            {/* Profile Info */}
            <div className="space-y-1 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-extrabold font-['Manrope'] text-white">
                  {currentUser.fullName}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-teal-200 border border-white/30 flex items-center gap-1.5">
                  {roleIcons[currentUser.role]}
                  <span className="capitalize">{currentUser.role} Account</span>
                </span>
                <span className="text-[11px] text-slate-300 font-mono">
                  {currentUser.countryName} ({currentUser.countryCode})
                </span>
              </div>

              <p className="text-xs text-slate-200 flex items-center gap-2 flex-wrap">
                <span>{currentUser.healthFacility}</span>
                <span>•</span>
                <span className="font-mono text-teal-300">ID: {currentUser.nationalHealthIdOrLicense}</span>
              </p>

              {/* XP Quick Pill */}
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-lg bg-black/40 text-[11px] font-mono text-amber-300 border border-amber-400/30">
                <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                <span>Level {currentUser.gamification.level} • {currentUser.gamification.currentXp}/{currentUser.gamification.nextLevelXp} XP</span>
                <span className="text-slate-400">•</span>
                <span className="text-emerald-300">{currentUser.gamification.dailyStreak} Day Streak</span>
              </div>
            </div>
          </div>

          {/* Success Banner */}
          {saveSuccessMsg && (
            <div className="mt-3 py-1 px-3 bg-emerald-600/90 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 animate-in fade-in">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{saveSuccessMsg}</span>
            </div>
          )}
        </div>

        {/* Navigation Tabs (borderless) */}
        <div className="bg-slate-100 p-2 px-4 sm:px-6 flex overflow-x-auto gap-1 text-xs font-semibold scrollbar-none">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-2 px-3.5 rounded-xl transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-white text-[#00A88F] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Profile &amp; Account</span>
          </button>

          <button
            onClick={() => setActiveTab('notes')}
            className={`py-2 px-3.5 rounded-xl transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'notes'
                ? 'bg-white text-[#00A88F] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>My Field Journal &amp; Notes ({currentUser.createdNotes.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('gamification')}
            className={`py-2 px-3.5 rounded-xl transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'gamification'
                ? 'bg-white text-[#00A88F] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-3.5 h-3.5 text-amber-500" />
            <span>Clinical XP &amp; Badges</span>
          </button>

          <button
            onClick={() => setActiveTab('bookmarks')}
            className={`py-2 px-3.5 rounded-xl transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'bookmarks'
                ? 'bg-white text-[#00A88F] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Saved Records</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`py-2 px-3.5 rounded-xl transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-white text-[#00A88F] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>System Preferences</span>
          </button>
        </div>

        {/* Tab Content Container */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {/* TAB 1: OVERVIEW & BIO */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {!isEditingProfile ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Full Name & Credentials
                      </span>
                      <p className="text-sm font-bold text-slate-900">{currentUser.fullName}</p>
                      <p className="text-xs text-slate-500">{currentUser.email}</p>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Assigned Health Facility
                      </span>
                      <p className="text-sm font-bold text-slate-900">{currentUser.healthFacility}</p>
                      <p className="text-xs text-slate-500">Jurisdiction: {currentUser.countryName}</p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Clinical Bio / Role Description
                    </span>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {currentUser.bio || 'No bio entered yet.'}
                    </p>
                  </div>

                  {/* Sovereign Authentication & Verification Card */}
                  <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-3 shadow-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-teal-400" />
                        <span className="text-xs font-bold text-white uppercase tracking-wider">Sovereign Identity & Verification</span>
                      </div>
                      {currentUser.emailVerified !== false ? (
                        <span className="px-2.5 py-1 rounded-md bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 text-[10px] font-mono font-bold flex items-center gap-1.5">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          <span>VERIFIED IDENTITY</span>
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-md bg-amber-950/80 text-amber-300 border border-amber-500/40 text-[10px] font-mono font-bold flex items-center gap-1.5">
                          <AlertCircle className="w-3 h-3 text-amber-400" />
                          <span>UNVERIFIED EMAIL</span>
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60 space-y-1">
                        <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-medium">
                          <Mail className="w-3.5 h-3.5 text-teal-400" />
                          <span>Email Status</span>
                        </div>
                        <p className="font-mono text-slate-200 text-xs font-semibold truncate">{currentUser.email}</p>
                        {currentUser.emailVerified !== false ? (
                          <p className="text-[10px] text-emerald-400">Cryptographically verified & enrolled</p>
                        ) : (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => onOpenAuthModal && onOpenAuthModal('verify-email', currentUser.email)}
                              className="px-2.5 py-1 rounded-md bg-teal-500 hover:bg-teal-400 text-[#071A2B] text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                            >
                              <span>Enter 6-Digit Code</span>
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60 space-y-1">
                        <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-medium">
                          <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                          <span>Password & Credentials</span>
                        </div>
                        <p className="text-slate-200 text-xs font-medium">
                          {currentUser.lastPasswordResetAt
                            ? `Last updated: ${new Date(currentUser.lastPasswordResetAt).toLocaleDateString()}`
                            : 'Active password protected'}
                        </p>
                        <div className="pt-1 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenAuthModal && onOpenAuthModal('forgot-password', currentUser.email)}
                            className="px-2.5 py-1 rounded-md bg-slate-700 hover:bg-slate-600 text-slate-200 text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                          >
                            <KeyRound className="w-3 h-3 text-amber-400" />
                            <span>Change / Reset Password</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                    <button
                      onClick={() => setIsEditingProfile(true)}
                      className="px-4 py-2 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs font-bold transition active:scale-95"
                    >
                      Edit Profile Information
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={onOpenCreateAccount}
                        className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Create New Profile</span>
                      </button>

                      <button
                        onClick={onOpenLogin}
                        className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Switch Account</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* Edit Profile Form */
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Display Name</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#00A88F]"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Health Facility / Clinic Unit</label>
                    <input
                      type="text"
                      value={editFacility}
                      onChange={(e) => setEditFacility(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#00A88F]"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Bio & Practice Focus</label>
                    <textarea
                      rows={3}
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#00A88F]"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#00A88F] text-white rounded-xl text-xs font-bold hover:bg-[#008f7a]"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              )}

              {/* Account Switcher: Strictly Super Admin Only */}
              {isSuperAdmin && (
                <div className="space-y-3 pt-4 border-t border-slate-200">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                    Super Admin · Switch Active User Account
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {allUsers.map((user) => (
                      <div
                        key={user.id}
                        onClick={() => onSwitchUser(user.id)}
                        className={`p-3 rounded-2xl border transition cursor-pointer flex items-center gap-2.5 ${
                          user.id === currentUser.id
                            ? 'border-[#00A88F] bg-teal-50/50 shadow-xs'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-xl bg-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                          {user.avatarUrl ? (
                            <SafeImage
                              src={user.avatarUrl}
                              alt={user.fullName}
                              className="w-full h-full object-cover"
                              fallback={<User className="w-5 h-5 text-slate-500" />}
                            />
                          ) : (
                            <User className="w-5 h-5 text-slate-500" />
                          )}
                        </div>
                        <div className="truncate">
                          <p className="text-xs font-bold text-slate-900 truncate">{user.fullName}</p>
                          <span className="text-[10px] text-slate-500 capitalize">{user.role}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: MY NOTES & FIELD JOURNAL */}
          {activeTab === 'notes' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 font-['Manrope']">
                    Personal Clinical Journal & Saved Observations
                  </h4>
                  <p className="text-xs text-slate-500">
                    Saved notes persist in your browser profile and sync across sessions
                  </p>
                </div>

                <button
                  onClick={() => setIsAddingNote(!isAddingNote)}
                  className="px-3 py-1.5 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition active:scale-95 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAddingNote ? 'Close Form' : 'New Note'}</span>
                </button>
              </div>

              {/* Add Note Form */}
              {isAddingNote && (
                <form
                  onSubmit={handleCreateNote}
                  className="p-4 bg-teal-50/50 border border-teal-200 rounded-2xl space-y-3 animate-in fade-in"
                >
                  <span className="text-xs font-extrabold text-teal-900 block">
                    Write New Journal Note
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Note Title (e.g. Sector 4 Vaccine Supply Check)"
                      value={noteTitle}
                      onChange={(e) => setNoteTitle(e.target.value)}
                      className="px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#00A88F]"
                      required
                    />

                    <select
                      value={noteCategory}
                      onChange={(e) => setNoteCategory(e.target.value as any)}
                      className="px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#00A88F]"
                    >
                      <option value="clinical">Clinical Consultation</option>
                      <option value="field">Field Screening</option>
                      <option value="research">Research / Epidemiological</option>
                      <option value="personal">Personal Log</option>
                    </select>
                  </div>

                  <textarea
                    rows={3}
                    placeholder="Enter observation notes, findings, follow-up instructions..."
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#00A88F]"
                    required
                  />

                  <input
                    type="text"
                    placeholder="Tags separated by commas (e.g. Malaria, Adherence, Rural)"
                    value={noteTags}
                    onChange={(e) => setNoteTags(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-[#00A88F]"
                  />

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddingNote(false)}
                      className="px-3 py-1.5 text-xs text-slate-600 hover:bg-white rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 bg-[#00A88F] text-white text-xs font-bold rounded-lg hover:bg-[#008f7a]"
                    >
                      Save to Profile
                    </button>
                  </div>
                </form>
              )}

              {/* List of Notes */}
              <div className="space-y-3">
                {currentUser.createdNotes.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-xs">
                    No notes recorded yet. Click "New Note" above to save clinical insights.
                  </div>
                ) : (
                  currentUser.createdNotes.map((note) => (
                    <div
                      key={note.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition space-y-2 shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-slate-900">
                            {note.title}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-slate-100 text-slate-700">
                            {note.category}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-slate-400">
                            {note.createdAt}
                          </span>
                          <button
                            onClick={() => handleDeleteNote(note.id)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                            title="Delete note"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed">
                        {note.content}
                      </p>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {note.tags.map((tag, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 text-[10px] font-medium border border-teal-100"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: GAMIFICATION & XP */}
          {activeTab === 'gamification' && (
            <div className="space-y-6">
              {/* Level & XP card */}
              <div className="bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-slate-50 border border-amber-300 rounded-3xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md">
                      <Award className="w-7 h-7" />
                    </div>
                    <div>
                      <span className="text-[11px] font-black uppercase tracking-wider text-amber-800">
                        {currentUser.gamification.levelTitle}
                      </span>
                      <h3 className="text-2xl font-black text-slate-900 font-['Manrope']">
                        Level {currentUser.gamification.level} Specialist
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-white border border-amber-200 shadow-2xs">
                    <Flame className="w-5 h-5 text-amber-500 fill-amber-500 animate-bounce" />
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">
                        Daily Streak
                      </span>
                      <span className="text-base font-extrabold text-slate-900 font-mono">
                        {currentUser.gamification.dailyStreak} Days Active
                      </span>
                    </div>
                  </div>
                </div>

                {/* XP Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-slate-700 font-mono">
                    <span>{currentUser.gamification.currentXp} XP</span>
                    <span>{currentUser.gamification.nextLevelXp} XP to Level {currentUser.gamification.level + 1}</span>
                  </div>
                  <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-amber-600 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          100,
                          (currentUser.gamification.currentXp / currentUser.gamification.nextLevelXp) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center">
                  <span className="text-2xl font-black text-slate-900 font-mono">
                    {currentUser.gamification.screeningsCompleted}
                  </span>
                  <p className="text-xs text-slate-500 mt-1">Screenings Logged</p>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center">
                  <span className="text-2xl font-black text-teal-700 font-mono">
                    {currentUser.gamification.triageReviewsCount}
                  </span>
                  <p className="text-xs text-slate-500 mt-1">AI Triage Audits</p>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center col-span-2 sm:col-span-1">
                  <span className="text-2xl font-black text-emerald-700 font-mono">
                    {currentUser.gamification.syncsPushed}
                  </span>
                  <p className="text-xs text-slate-500 mt-1">Offline Sync Batches</p>
                </div>
              </div>

              {/* Badges List */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Earned Competency Badges ({currentUser.gamification.badges.length})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentUser.gamification.badges.map((b) => (
                    <div
                      key={b.id}
                      className="p-3.5 rounded-2xl border border-amber-200 bg-amber-50/40 flex items-start gap-3"
                    >
                      <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                        <Award className="w-5 h-5 text-amber-200" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">{b.title}</p>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                          {b.description}
                        </p>
                        <span className="text-[10px] font-mono text-amber-700 block mt-1">
                          Earned on {b.unlockedAt}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: BOOKMARKS & SAVED CONTENT */}
          {activeTab === 'bookmarks' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900 font-['Manrope']">
                  Saved Patient Watchlist & Pinned Surveillance Alerts
                </h4>
                <p className="text-xs text-slate-500">
                  Quick access to high-priority records and monitored outbreaks
                </p>
              </div>

              <div className="space-y-3">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Bookmarked Patient Records:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentUser.savedPatientIds.map((pid) => (
                    <div
                      key={pid}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[#00A88F]/20 text-[#00A88F] flex items-center justify-center font-mono font-bold text-xs">
                          {pid}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800">
                            {pid === 'PAT-001' ? 'Grace Achieng (Active)' : `Patient File ${pid}`}
                          </p>
                          <span className="text-[10px] text-slate-500">Longitudinal Clinical File</span>
                        </div>
                      </div>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-semibold">
                        Monitored
                      </span>
                    </div>
                  ))}
                </div>

                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block pt-3">
                  Pinned Epidemic Alerts:
                </span>
                <div className="flex flex-wrap gap-2">
                  {currentUser.pinnedDiseaseAlerts.map((d, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-1.5"
                    >
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                      <span>{d} Outbreak Stream</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: SYSTEM PREFERENCES */}
          {activeTab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="space-y-5">
              <div>
                <h4 className="text-sm font-bold text-slate-900 font-['Manrope']">
                  Application Settings & Offline Behavior
                </h4>
                <p className="text-xs text-slate-500">
                  Configure hardware resilience, biometric security, and network modes
                </p>
              </div>

              <div className="space-y-3">
                {/* Offline First */}
                <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">Offline-First Data Storage</span>
                    <span className="text-[11px] text-slate-500">
                      Cache patient records and screening forms in indexed local storage
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={localSettings.offlineFirstMode}
                    onChange={(e) =>
                      setLocalSettings({ ...localSettings, offlineFirstMode: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#00A88F] rounded cursor-pointer"
                  />
                </div>

                {/* Low Bandwidth */}
                <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">Low-Bandwidth Compression</span>
                    <span className="text-[11px] text-slate-500">
                      Default to compressed text streams and suppress high-res imaging thumbnails
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={localSettings.lowBandwidthOptimization}
                    onChange={(e) =>
                      setLocalSettings({ ...localSettings, lowBandwidthOptimization: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#00A88F] rounded cursor-pointer"
                  />
                </div>

                {/* Biometric Gate */}
                <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">Biometric Security Gate</span>
                    <span className="text-[11px] text-slate-500">
                      Require fingerprint or face ID before opening confidential health files
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={localSettings.biometricGateRequired}
                    onChange={(e) =>
                      setLocalSettings({ ...localSettings, biometricGateRequired: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#00A88F] rounded cursor-pointer"
                  />
                </div>

                {/* Sound Alerts */}
                <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">Auditory Health Alerts</span>
                    <span className="text-[11px] text-slate-500">
                      Enable speech synthesis and audio warning beeps for critical vitals
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={localSettings.soundAlertsEnabled}
                    onChange={(e) =>
                      setLocalSettings({ ...localSettings, soundAlertsEnabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#00A88F] rounded cursor-pointer"
                  />
                </div>

                {/* Language Default */}
                <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">Default African Language</span>
                    <span className="text-[11px] text-slate-500">
                      Preferred dialect for AI Health Navigator and voice assistance
                    </span>
                  </div>
                  <select
                    value={localSettings.defaultLanguage}
                    onChange={(e) =>
                      setLocalSettings({
                        ...localSettings,
                        defaultLanguage: e.target.value as AfricanLanguage,
                      })
                    }
                    className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800"
                  >
                    {AFRICAN_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.name} ({l.nativeName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-3">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs font-bold transition shadow-xs active:scale-95"
                >
                  Save System Preferences
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>Signed in as <strong>{currentUser.email}</strong></span>

          <div className="flex items-center gap-2">
            <button
              onClick={onLogout}
              className="px-3 py-1.5 text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-xl font-bold flex items-center gap-1.5 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>

            <button
              onClick={onClose}
              className="px-4 py-1.5 bg-slate-900 hover:bg-black text-white rounded-xl font-bold transition"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
  );
};
