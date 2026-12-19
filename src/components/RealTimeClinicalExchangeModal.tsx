import React, { useState, useEffect } from 'react';
import {
  Radio,
  Send,
  X,
  CheckCircle2,
  AlertTriangle,
  Stethoscope,
  Heart,
  Users,
  Eye,
  Pill,
  Microscope,
  Building2,
  Shield,
  FileSpreadsheet,
  Share2,
  MessageSquare,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { UserRole } from '../types';
import {
  getSharedEvents,
  sendSharedEvent,
  acknowledgeSharedEvent,
  subscribeSharedEvents,
  ClinicalSharedEvent,
} from '../data/realTimeClinicalExchange';
import { UserAccount } from '../data/userProfileStore';

interface RealTimeClinicalExchangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount;
}

export const RealTimeClinicalExchangeModal: React.FC<RealTimeClinicalExchangeModalProps> = ({
  isOpen,
  onClose,
  currentUser,
}) => {
  const [events, setEvents] = useState<ClinicalSharedEvent[]>(() => getSharedEvents());
  const [filterRole, setFilterRole] = useState<string>('all');
  const [newMessage, setNewMessage] = useState('');
  const [targetRole, setTargetRole] = useState<UserRole | 'all'>('doctor');
  const [priority, setPriority] = useState<'routine' | 'urgent' | 'stat'>('routine');
  const [sentNotice, setSentNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeSharedEvents((updated) => {
      setEvents(updated);
    });
    return unsubscribe;
  }, []);

  if (!isOpen) return null;

  const roleLabels: Record<UserRole, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
    doctor: { label: 'Doctor / Clinician', icon: Stethoscope },
    patient: { label: 'Patient & Family', icon: Heart },
    chw: { label: 'Community Health Worker', icon: Users },
    pharmacist: { label: 'Pharmacy Network', icon: Pill },
    lab: { label: 'Diagnostic Laboratory', icon: Microscope },
    government: { label: 'National Command', icon: Building2 },
    admin: { label: 'Super Admin & AI Ethics', icon: Shield },
    researcher: { label: 'Health Data Lab', icon: FileSpreadsheet },
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    sendSharedEvent({
      senderRole: currentUser.role,
      senderName: currentUser.fullName,
      targetRole: targetRole,
      category: 'secure_message',
      title: `Live Transmission from ${currentUser.fullName} (${currentUser.role.toUpperCase()})`,
      content: newMessage.trim(),
      priority: priority,
    });

    setNewMessage('');
    setSentNotice('Transmission broadcasted in real time across the clinical mesh.');
    setTimeout(() => setSentNotice(null), 3000);
  };

  const isDoctor = currentUser.role === 'doctor';

  const roleVisibleEvents = events.filter((e) => {
    // Only Doctor/Clinician has full practice overview of all events
    if (isDoctor) return true;
    // Other roles only see events addressed to them, sent by them, or broadcast to all
    return e.senderRole === currentUser.role || e.targetRole === currentUser.role || e.targetRole === 'all';
  });

  const filteredEvents = roleVisibleEvents.filter((e) => {
    if (filterRole === 'all') return true;
    return e.senderRole === filterRole || e.targetRole === filterRole;
  });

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
              <ArrowRight className="w-4 h-4 text-teal-400 rotate-180" />
              <span>Back to Workspace</span>
            </button>
            <div className="h-5 w-px bg-slate-700/60 hidden sm:block" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Real-Time Clinical Interoperability Exchange
                </span>
                <span className="text-[10px] bg-teal-950 text-teal-300 font-mono px-2 py-0.5 rounded-full border border-teal-500/30 font-bold">
                  LIVE MESH
                </span>
                {isDoctor && (
                  <span className="text-[10px] bg-indigo-950 text-indigo-300 font-mono px-2 py-0.5 rounded-full border border-indigo-500/30 font-bold">
                    FULL DIRECTOR OVERSIGHT
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Secure inter-role messaging, automated referrals, e-prescription feeds, and stat lab notifications
              </p>
            </div>
          </div>
        </div>

        {/* Content Card */}
        <div className="bg-[#071A2B] text-slate-100 rounded-3xl w-full border border-teal-500/30 shadow-2xl overflow-hidden flex flex-col">
          {/* Header */}
          <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/80 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-400 border border-teal-500/40 flex items-center justify-center">
                <Radio className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-['Manrope'] font-black text-base text-white">
                    Clinical Message Bus & Live Interoperability Grid
                  </h3>
                </div>
                <p className="text-[11px] text-slate-400">
                  {isDoctor
                    ? 'Doctor Director clearance: Viewing practice-wide real-time transmissions and orders.'
                    : `Role clearance for ${currentUser.fullName} (${currentUser.role.toUpperCase()}): Viewing targeted transmissions and broadcasts.`}
                </p>
              </div>
            </div>
          </div>

        {/* Filter bar */}
        <div className="p-3 bg-slate-900/40 border-b border-slate-800 flex items-center gap-2 overflow-x-auto text-xs shrink-0">
          <span className="text-slate-400 text-[11px] font-bold px-2">Filter Feed:</span>
          {['all', 'doctor', 'pharmacist', 'lab', 'chw', 'patient'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setFilterRole(r)}
              className={`px-3 py-1 rounded-lg font-bold text-xs capitalize transition cursor-pointer ${
                filterRole === r
                  ? 'bg-[#00A88F] text-white shadow-xs'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        {/* Content Body: Events on left, send broadcast on right */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Events Stream (7 cols) */}
          <div className="lg:col-span-7 space-y-3">
            <span className="text-[11px] font-mono text-teal-400 uppercase tracking-wider block font-bold">
              Active Transmissions & Clinical Pings ({filteredEvents.length}):
            </span>

            {filteredEvents.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                No events found matching this filter.
              </div>
            ) : (
              filteredEvents.map((evt) => {
                const SenderIcon = roleLabels[evt.senderRole]?.icon || Stethoscope;
                const isUrgent = evt.priority === 'urgent' || evt.priority === 'stat';
                return (
                  <div
                    key={evt.id}
                    className={`p-4 rounded-2xl border text-xs space-y-2 transition ${
                      isUrgent
                        ? 'bg-rose-950/30 border-rose-500/40'
                        : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-slate-800 flex items-center justify-center text-teal-400">
                          <SenderIcon className="w-3.5 h-3.5" />
                        </div>
                        <span className="font-bold text-white text-xs">{evt.title}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">{evt.timestamp}</span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed pl-8">
                      {evt.content}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1.5 border-t border-slate-800/80 pl-8">
                      <div className="flex items-center gap-2">
                        <span className="text-teal-300 font-semibold">{evt.senderName}</span>
                        <span>→ Target: <strong className="text-white uppercase">{evt.targetRole}</strong></span>
                      </div>
                      {evt.status !== 'acknowledged' && (
                        <button
                          type="button"
                          onClick={() => acknowledgeSharedEvent(evt.id)}
                          className="text-teal-400 hover:text-teal-300 font-semibold cursor-pointer underline"
                        >
                          Acknowledge
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Send Real-Time Broadcast (5 cols) */}
          <div className="lg:col-span-5 bg-slate-900/90 p-5 rounded-2xl border border-slate-800 space-y-4 h-fit">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-teal-400" />
              <h4 className="font-bold text-sm text-white">Broadcast Real-Time Update</h4>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Transmit an encrypted clinical message, patient update, or urgent referral into the recipient's live workspace.
            </p>

            {sentNotice && (
              <div className="p-3 bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{sentNotice}</span>
              </div>
            )}

            <form onSubmit={handleSendMessage} className="space-y-3 text-xs">
              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">
                  Recipient Role:
                </label>
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value as any)}
                  className="w-full p-2.5 bg-slate-950 text-white rounded-xl border border-slate-700 text-xs focus:outline-none focus:border-teal-400"
                >
                  <option value="doctor">Doctor / Clinician (Dr. Simao)</option>
                  <option value="pharmacist">Pharmacy Network (Pharm. Mwangi)</option>
                  <option value="lab">Diagnostic Laboratory (Tariro Moyo)</option>
                  <option value="chw">Community Health Worker (Mama Fatuma)</option>
                  <option value="government">National Command Center (Director Kwesi)</option>
                  <option value="admin">Super Admin & AI Ethics (Bioethics Directorate)</option>
                  <option value="patient">Patient & Family</option>
                  <option value="all">Entire Clinical Mesh (All Roles)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">
                  Transmission Urgency:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['routine', 'urgent', 'stat'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`py-1.5 rounded-lg text-[11px] font-bold uppercase transition cursor-pointer ${
                        priority === p
                          ? p === 'stat'
                            ? 'bg-rose-600 text-white'
                            : p === 'urgent'
                            ? 'bg-amber-600 text-white'
                            : 'bg-teal-600 text-white'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">
                  Clinical Message / Order:
                </label>
                <textarea
                  rows={4}
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Enter details to transmit in real time..."
                  className="w-full p-3 bg-slate-950 text-white rounded-xl border border-slate-700 text-xs focus:outline-none focus:border-teal-400 resize-none"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-gradient-to-r from-teal-500 to-[#00A88F] hover:from-teal-400 hover:to-teal-600 text-slate-950 font-extrabold text-xs rounded-xl shadow-md transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Transmit Now</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
  );
};
