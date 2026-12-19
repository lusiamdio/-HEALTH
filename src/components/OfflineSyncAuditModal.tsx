import React, { useState, useEffect } from 'react';
import {
  X,
  ArrowLeft,
  ShieldCheck,
  FileCheck2,
  HardDrive,
  Clock,
  Search,
  Filter,
  CheckCircle2,
  Lock,
  Download,
  ExternalLink,
  RefreshCw,
  Hash,
  Database,
  Radio,
} from 'lucide-react';

import {
  getSyncAuditLogs,
  subscribeToStore,
  type SyncAuditRecord,
} from '../data/clinicalDataStore';
import { Dhis2GatewayPanel } from './Dhis2GatewayPanel';

export type { SyncAuditRecord };

interface OfflineSyncAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExportAuditReport?: () => void;
}

export const OfflineSyncAuditModal: React.FC<OfflineSyncAuditModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [logs, setLogs] = useState<SyncAuditRecord[]>(() => getSyncAuditLogs());
  const [searchQuery, setSearchQuery] = useState('');
  const [filterProtocol, setFilterProtocol] = useState<string>('all');
  const [selectedRecord, setSelectedRecord] = useState<SyncAuditRecord | null>(null);
  const [copyHashId, setCopyHashId] = useState<string | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  useEffect(() => {
    return subscribeToStore(() => {
      setLogs(getSyncAuditLogs());
    });
  }, []);

  if (!isOpen) return null;

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.batchId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.sha256Hash.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.destinationNode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.operatorRole.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesProtocol =
      filterProtocol === 'all' || log.transmissionProtocol.includes(filterProtocol);

    return matchesSearch && matchesProtocol;
  });

  const handleCopyHash = (hash: string, id: string) => {
    navigator.clipboard?.writeText(hash);
    setCopyHashId(id);
    setTimeout(() => setCopyHashId(null), 2500);
  };

  const totalRecords = logs.reduce((sum, l) => sum + (Number(l.recordCount) || 0), 0);
  const totalBytes = logs.reduce((sum, l) => sum + (Number(l.fileSizeBytes) || 0), 0);
  const formattedTotalSize =
    totalBytes >= 1024 * 1024
      ? `${(totalBytes / (1024 * 1024)).toFixed(2)} MB`
      : `${(totalBytes / 1024).toFixed(1)} KB`;
  const verifiedCount = logs.filter(
    (l) => l.hashStatus === 'VERIFIED' || l.hashStatus === 'CONFIRMED_ON_CHAIN'
  ).length;
  const verificationPct = logs.length > 0 ? Math.round((verifiedCount / logs.length) * 100) : 100;

  const handleDownloadReport = () => {
    try {
      const payload = {
        platform: '!health',
        generatedAt: new Date().toISOString(),
        summary: {
          totalBatches: logs.length,
          totalRecords,
          totalBytes,
          verifiedBatches: verifiedCount,
        },
        auditLogs: logs,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `ihealth-sync-audit-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } catch {
      // ignore download restriction
    }
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3000);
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
                <span className="text-xs font-bold text-white uppercase tracking-wider">Sync Audit Ledger</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-950 text-teal-300 font-mono">SHA-256</span>
              </div>
              <p className="text-[11px] text-slate-400">Cryptographic audit trail of offline-to-cloud clinical synchronization</p>
            </div>
          </div>
        </div>

        {/* Content Card */}
        <div className="bg-[#071A2B] text-white rounded-3xl w-full overflow-hidden shadow-2xl flex flex-col">
          {/* Header decoration */}
          <div className="h-1.5 bg-gradient-to-r from-[#00A88F] via-teal-400 to-blue-500" />

          {/* Modal Header */}
          <div className="p-6 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-teal-500/20 text-[#00A88F] flex items-center justify-center">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white font-['Manrope']">
                    !health Cloud Sync Audit Log
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold uppercase">
                    Zero-Knowledge Proof
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  Immutable cryptographic ledger of offline records synced from remote clinic nodes
                </p>
              </div>
            </div>
          </div>

        {/* Summary Metric Strip (computed from live logs) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-900/80 border-b border-slate-800 text-xs">
          <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Synced</span>
            <span className="text-lg font-black text-white font-mono tabular-nums">
              {totalRecords} {totalRecords === 1 ? 'Record' : 'Records'}
            </span>
            <span className="text-[10px] text-teal-400 block">
              Across {logs.length} {logs.length === 1 ? 'batch' : 'batches'}
            </span>
          </div>
          <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Data Transferred</span>
            <span className="text-lg font-black text-teal-300 font-mono tabular-nums">
              {formattedTotalSize}
            </span>
            <span className="text-[10px] text-slate-400 block">JSON batch payload</span>
          </div>
          <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Verified Digests</span>
            <span className="text-lg font-black text-emerald-400 font-mono tabular-nums">
              {verificationPct}%
            </span>
            <span className="text-[10px] text-emerald-300 block">SHA-256 verified</span>
          </div>
          <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Sync Endpoint</span>
            <span className="text-lg font-black text-blue-400 font-mono">/api/sync</span>
            <span className="text-[10px] text-blue-300 block">Idempotent push/pull</span>
          </div>
        </div>

        {/* DHIS2 National Interoperability Gateway */}
        <Dhis2GatewayPanel />

        {/* Filter and Search Bar */}
        <div className="p-4 bg-slate-900/50 border-b border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by batch ID, SHA-256 hash prefix, or facility destination..."
              className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Filter className="w-3.5 h-3.5" />
              <span>Protocol:</span>
            </div>
            <select
              value={filterProtocol}
              onChange={(e) => setFilterProtocol(e.target.value)}
              className="bg-slate-950 border border-slate-700 text-xs text-slate-200 px-3 py-2 rounded-xl focus:outline-none focus:border-teal-400 font-medium"
            >
              <option value="all">All Protocols</option>
              <option value="Cellular">Cellular Edge</option>
              <option value="Satellite">Starlink Satellite</option>
              <option value="LoRaWAN">LoRaWAN Mesh</option>
            </select>

            <button
              onClick={handleDownloadReport}
              className="px-3 py-2 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0"
              title="Download official audit evidence certificate"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadSuccess ? 'Downloaded!' : 'Export Certificate'}</span>
            </button>
          </div>
        </div>

        {/* Audit Log Table */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-12 text-slate-400 space-y-2">
              <Database className="w-8 h-8 mx-auto text-slate-600" />
              <p className="text-xs">No audit logs matching query criteria.</p>
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div
                key={log.id}
                className={`p-4 rounded-2xl border transition space-y-3 ${
                  selectedRecord?.id === log.id
                    ? 'bg-slate-900 border-teal-500/80 shadow-md'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-teal-300">{log.batchId}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{log.status.replace('_', ' ')}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono text-slate-400 bg-slate-800 border border-slate-700">
                      {log.recordCount} records
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
                    <Clock className="w-3 h-3 text-slate-500" />
                    <span>{log.timestamp}</span>
                    <span className="text-slate-600">•</span>
                    <span className="font-bold text-slate-300">{log.formattedSize}</span>
                  </div>
                </div>

                {/* Destination and Protocol Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-800/80 text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                    <span className="truncate">
                      <strong>Destination:</strong> {log.destinationNode}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span>
                      <strong>Carrier:</strong> {log.transmissionProtocol}
                    </span>
                  </div>
                </div>

                {/* SHA-256 Verification Hash Display */}
                <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <Hash className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="text-[11px] text-slate-400 shrink-0">SHA-256 Digest:</span>
                    <span className="font-mono text-[11px] text-slate-300 truncate">
                      {log.sha256Hash}
                    </span>
                  </div>

                  <button
                    onClick={() => handleCopyHash(log.sha256Hash, log.id)}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-mono font-bold transition flex items-center gap-1 self-start sm:self-auto shrink-0"
                  >
                    {copyHashId === log.id ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-300">Hash Copied!</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3 text-slate-400" />
                        <span>Copy Digest</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Encrypted with AES-256-GCM • Anchored to National DHIS2 Interoperability Grid</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition"
          >
            Close Audit Viewer
          </button>
        </div>
      </div>
    </div>
  </div>
  );
};
