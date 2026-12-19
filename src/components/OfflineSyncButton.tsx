import React from 'react';
import { RefreshCw, CloudUpload, CheckCircle2, Cloud, Database, History, FileCheck } from 'lucide-react';
import { SyncProgressState } from '../types';

interface OfflineSyncButtonProps {
  syncState: SyncProgressState;
  onSync: () => void;
  offlineQueueCount: number;
  variant?: 'compact' | 'standard' | 'banner';
  className?: string;
  onOpenAuditLogs?: () => void;
}

export const OfflineSyncButton: React.FC<OfflineSyncButtonProps> = ({
  syncState,
  onSync,
  offlineQueueCount,
  variant = 'standard',
  className = '',
  onOpenAuditLogs,
}) => {
  const { isSyncing, progress, stageText, justCompleted } = syncState;

  if (variant === 'compact') {
    return (
      <div className="inline-flex items-center gap-1.5">
        <button
          onClick={onSync}
          disabled={isSyncing}
          title="Synchronize offline records with National Health Cloud"
          className={`relative overflow-hidden px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1.5 border select-none active:scale-95 ${
            justCompleted
              ? 'bg-emerald-600 border-emerald-400 text-white'
              : isSyncing
              ? 'bg-slate-900 border-teal-500 text-teal-200'
              : offlineQueueCount > 0
              ? 'bg-[#00A88F] hover:bg-[#008f7a] border-teal-400/50 text-white shadow-xs'
              : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
          } ${className}`}
        >
          {/* Animated Fill Bar inside button */}
          {isSyncing && (
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-teal-600 to-[#00A88F] transition-all duration-300 pointer-events-none opacity-80"
              style={{ width: `${progress}%` }}
            />
          )}

          <div className="relative z-10 flex items-center gap-1.5">
            {justCompleted ? (
              <>
                <CheckCircle2 className="w-3 h-3 text-white" />
                <span>Synced!</span>
              </>
            ) : isSyncing ? (
              <>
                <RefreshCw className="w-3 h-3 animate-spin text-white" />
                <span className="font-mono">{progress}%</span>
              </>
            ) : (
              <>
                <CloudUpload className="w-3 h-3" />
                <span>Sync {offlineQueueCount > 0 ? `(${offlineQueueCount})` : ''}</span>
              </>
            )}
          </div>
        </button>

        {onOpenAuditLogs && (
          <button
            onClick={onOpenAuditLogs}
            title="View sync audit history & verification hashes"
            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
          >
            <History className="w-3 h-3" />
          </button>
        )}
      </div>
    );
  }

  // Standard & Banner Variants
  return (
    <div className="inline-flex items-center gap-2">
      <button
        onClick={onSync}
        disabled={isSyncing}
        className={`relative overflow-hidden rounded-xl border text-xs font-bold transition select-none shadow-sm active:scale-98 text-left ${
          justCompleted
            ? 'bg-emerald-700 border-emerald-500 text-white'
            : isSyncing
            ? 'bg-slate-950 border-teal-500/80 text-white min-w-[240px] sm:min-w-[280px]'
            : offlineQueueCount > 0
            ? 'bg-gradient-to-r from-[#00A88F] to-teal-700 hover:from-teal-600 hover:to-teal-800 border-teal-400/40 text-white'
            : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
        } ${variant === 'banner' ? 'px-3 py-1.5' : 'px-3.5 py-2'} ${className}`}
      >
        {/* Background Progress Bar running inside button */}
        {isSyncing && (
          <div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-teal-600 via-[#00A88F] to-emerald-500 transition-all duration-300 pointer-events-none opacity-85"
            style={{ width: `${progress}%` }}
          />
        )}

        {/* Button Content */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {justCompleted ? (
              <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center">
                <CheckCircle2 className="w-3.5 h-3.5 text-white" />
              </div>
            ) : isSyncing ? (
              <div className="w-5 h-5 rounded-full bg-teal-500/30 flex items-center justify-center">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-teal-200" />
              </div>
            ) : (
              <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center">
                <CloudUpload className="w-3.5 h-3.5 text-white" />
              </div>
            )}

            <div className="truncate">
              {justCompleted ? (
                <span className="font-bold text-white">Records Synced to National Cloud</span>
              ) : isSyncing ? (
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-white leading-tight truncate">
                    {stageText}
                  </span>
                  <span className="text-[10px] text-teal-100 font-mono">
                    Streaming payload to Africa CDC Cloud
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span>
                    {offlineQueueCount > 0
                      ? `Sync ${offlineQueueCount} Offline ${offlineQueueCount === 1 ? 'Record' : 'Records'}`
                      : 'Sync to National Cloud'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Progress percent badge */}
          {isSyncing && (
            <div className="bg-slate-900/80 px-2 py-0.5 rounded text-[11px] font-mono font-bold text-teal-300 border border-teal-500/40">
              {progress}%
            </div>
          )}

          {justCompleted && (
            <div className="text-[10px] uppercase tracking-wider font-extrabold text-emerald-100 bg-white/20 px-1.5 py-0.5 rounded">
              Success
            </div>
          )}

          {!isSyncing && !justCompleted && offlineQueueCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping" />
          )}
        </div>
      </button>

      {onOpenAuditLogs && (
        <button
          onClick={onOpenAuditLogs}
          title="Open Sync Audit Logs & Cryptographic Proofs"
          className="px-2.5 py-2 bg-slate-900 hover:bg-slate-800 text-teal-300 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition active:scale-95 shrink-0"
        >
          <History className="w-3.5 h-3.5 text-teal-400" />
          <span className="hidden sm:inline">Audit Logs</span>
        </button>
      )}
    </div>
  );
};
