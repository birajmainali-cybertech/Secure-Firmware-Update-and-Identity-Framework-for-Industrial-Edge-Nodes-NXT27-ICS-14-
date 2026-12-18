import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Info,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { filterAuditEvents } from '../simulation/otaEngine';
import type { AuditCategory, AuditEvent } from '../simulation/types';

interface AuditLogSectionProps {
  events: AuditEvent[];
  onClearLog: () => void;
  onResetDemo: () => void;
}

const FILTER_OPTIONS: Array<{ key: 'all' | AuditCategory; label: string }> = [
  { key: 'all', label: 'All Events' },
  { key: 'verification', label: 'Verifications' },
  { key: 'alert', label: 'Security Alerts' },
  { key: 'rollback', label: 'Rollbacks' },
  { key: 'identity', label: 'Identity & CA' },
];

export const AuditLogSection: React.FC<AuditLogSectionProps> = ({
  events,
  onClearLog,
  onResetDemo,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | AuditCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = filterAuditEvents(events, activeCategory, searchQuery);

  return (
    <section
      id="audit-log"
      aria-labelledby="audit-log-heading"
      className="scroll-mt-20 rounded-lg border border-slate-800/90 bg-[#111A27]"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-800/90 px-5 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <FileText className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
            <h2 id="audit-log-heading" className="font-display text-base font-semibold text-slate-100">
              Security Audit &amp; OTA Event Log
            </h2>
          </div>
          <p className="text-xs text-slate-400 tabular-nums">
            Showing {filtered.length} of {events.length} recorded cryptographic and lifecycle events
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Filter audit events"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search node or hash..."
              className="w-48 sm:w-56 rounded-md border border-slate-700 bg-[#0D1520] pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
          </div>

          <div
            role="group"
            aria-label="Filter events by category"
            className="flex flex-wrap items-center gap-1 rounded-md border border-slate-800 bg-[#0D1520] p-1"
          >
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                aria-pressed={activeCategory === opt.key}
                onClick={() => setActiveCategory(opt.key)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  activeCategory === opt.key
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClearLog}
            disabled={events.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 bg-slate-800/80 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Log
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 text-center space-y-3">
          <p className="text-sm font-medium text-slate-200">
            {events.length === 0
              ? 'Audit log cleared for live demonstration'
              : 'No matching security events found'}
          </p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {events.length === 0
              ? 'Trigger an OTA update, revoke a device certificate, or reset the demo baseline to populate new timestamped audit records.'
              : 'Clear your category filter or search query to inspect all recorded events.'}
          </p>
          {events.length === 0 ? (
            <button
              type="button"
              onClick={onResetDemo}
              className="px-4 py-2 text-xs font-medium rounded-md bg-sky-600 hover:bg-sky-500 text-white transition-colors cursor-pointer"
            >
              Restore Demo Baseline
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 text-xs font-medium rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800/90 text-xs font-medium text-slate-400">
                <th className="py-2.5 px-5">Timestamp</th>
                <th className="py-2.5 px-4">Node</th>
                <th className="py-2.5 px-4">Outcome / Event</th>
                <th className="py-2.5 px-4">Verification Detail</th>
                <th className="py-2.5 px-5 text-right">Digest / Cert</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {filtered.map((evt) => {
                const SeverityIcon =
                  evt.severity === 'critical'
                    ? ShieldAlert
                    : evt.severity === 'warning'
                    ? AlertTriangle
                    : evt.severity === 'success'
                    ? CheckCircle2
                    : Info;
                const severityColor =
                  evt.severity === 'critical'
                    ? 'text-rose-400'
                    : evt.severity === 'warning'
                    ? 'text-amber-400'
                    : evt.severity === 'success'
                    ? 'text-emerald-400'
                    : 'text-sky-400';

                return (
                  <tr key={evt.id} className="hover:bg-slate-800/25 transition-colors">
                    <td className="py-3 px-5 font-mono text-slate-400 whitespace-nowrap tabular-nums">
                      {evt.timestamp}
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-sky-300 whitespace-nowrap">
                      {evt.nodeId}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className={`inline-flex items-center gap-1.5 font-medium ${severityColor}`}>
                        <SeverityIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{evt.title}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-300 max-w-md">{evt.detail}</td>
                    <td className="py-3 px-5 text-right font-mono text-slate-400 whitespace-nowrap">
                      {evt.digestPreview ?? '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
