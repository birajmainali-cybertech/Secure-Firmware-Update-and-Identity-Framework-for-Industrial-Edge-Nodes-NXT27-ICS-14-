import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  KeyRound,
  Plus,
  RotateCcw,
  ShieldBan,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { EdgeNode } from '../simulation/types';
import type { ProvisionNodeInput } from '../simulation/otaEngine';

interface CaManagerSectionProps {
  nodes: EdgeNode[];
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
  onProvisionNode: (input: ProvisionNodeInput) => void;
  onToggleCertStatus: (nodeId: string) => void;
}

export const CaManagerSection: React.FC<CaManagerSectionProps> = ({
  nodes,
  selectedNodeId,
  onSelectNode,
  onProvisionNode,
  onToggleCertStatus,
}) => {
  const [showProvisionForm, setShowProvisionForm] = useState(false);
  const [nodeName, setNodeName] = useState('');
  const [deviceType, setDeviceType] = useState<EdgeNode['deviceType']>('Sensor');
  const [zone, setZone] = useState('Plant Floor · Zone B');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedCertId, setCopiedCertId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nodeName.trim()) {
      setFormError('Enter a descriptive device name (e.g., Turbine Vibration Monitor).');
      return;
    }
    onProvisionNode({
      name: nodeName.trim(),
      deviceType,
      zone: zone.trim() || 'Plant Floor · Zone B',
    });
    setNodeName('');
    setZone('Plant Floor · Zone B');
    setFormError(null);
    setShowProvisionForm(false);
  };

  const handleCopyFingerprint = (certId: string, fingerprint: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(fingerprint).catch(() => {});
    }
    setCopiedCertId(certId);
    setTimeout(() => setCopiedCertId((curr) => (curr === certId ? null : curr)), 1600);
  };

  const activeCount = nodes.filter((n) => n.certStatus === 'active').length;
  const revokedCount = nodes.length - activeCount;

  return (
    <section
      id="ca-manager"
      aria-labelledby="ca-manager-heading"
      className="scroll-mt-20 rounded-lg border border-slate-800/90 bg-[#111A27]"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800/90 px-5 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
            <h2 id="ca-manager-heading" className="font-display text-base font-semibold text-slate-100">
              Device Identity &amp; Local CA Manager
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Issuer: <span className="font-mono text-slate-300">CN=NXT27-ICS-Local-Root-CA</span>
            <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
            <span className="tabular-nums">{activeCount} active</span>
            <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
            <span className="tabular-nums">{revokedCount} revoked</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowProvisionForm((prev) => !prev);
            setFormError(null);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-sky-600 hover:bg-sky-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          {showProvisionForm ? (
            <>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Close Form
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Provision Node
            </>
          )}
        </button>
      </div>

      {showProvisionForm && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="border-b border-slate-800/90 bg-[#0D1520] px-5 py-4 space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-5">
              <label
                htmlFor="provision-node-name"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Edge Device Name
              </label>
              <input
                id="provision-node-name"
                type="text"
                value={nodeName}
                onChange={(e) => {
                  setNodeName(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="e.g. Turbine Vibration Monitor"
                className="w-full rounded-md border border-slate-700 bg-[#111A27] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="provision-node-type"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Controller Type
              </label>
              <select
                id="provision-node-type"
                value={deviceType}
                onChange={(e) => setDeviceType(e.target.value as EdgeNode['deviceType'])}
                className="w-full rounded-md border border-slate-700 bg-[#111A27] px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              >
                <option value="Sensor">Sensor</option>
                <option value="PLC">PLC</option>
                <option value="Telemetry">Telemetry</option>
                <option value="Actuator">Actuator</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="provision-node-zone"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Plant Zone
              </label>
              <input
                id="provision-node-zone"
                type="text"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-[#111A27] px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full px-4 py-2 text-xs font-medium rounded-md bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                Issue X.509 Cert
              </button>
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-rose-400">
              {formError}
            </p>
          )}
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800/90 text-xs font-medium text-slate-400">
              <th className="py-3 px-5">Edge Node</th>
              <th className="py-3 px-4">X.509 Identity &amp; SHA-256 Fingerprint</th>
              <th className="py-3 px-4">Dual-Partition Slots (A / B)</th>
              <th className="py-3 px-4">Certificate &amp; Node State</th>
              <th className="py-3 px-5 text-right">Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 text-sm">
            {nodes.map((node) => {
              const isSelected = node.id === selectedNodeId;
              const isRevoked = node.certStatus === 'revoked';

              return (
                <tr
                  key={node.id}
                  className={`transition-colors ${
                    isSelected ? 'bg-sky-950/25' : 'hover:bg-slate-800/30'
                  }`}
                >
                  <td className="py-3.5 px-5 align-top">
                    <div className="font-mono text-xs font-semibold text-sky-300">
                      {node.id}
                    </div>
                    <div className="font-medium text-slate-100 mt-0.5">{node.name}</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {node.deviceType} · {node.zone} · <span className="font-mono">{node.ipAddress}</span>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 align-top">
                    <div className="font-mono text-xs font-medium text-slate-200">
                      {node.certId}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span
                        title={node.certFingerprint}
                        className="font-mono text-xs text-slate-400 truncate max-w-[230px]"
                      >
                        {node.certFingerprint}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyFingerprint(node.certId, node.certFingerprint)}
                        aria-label={`Copy fingerprint for ${node.id}`}
                        className="p-1 text-slate-400 hover:text-slate-100 rounded transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                      >
                        {copiedCertId === node.certId ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 align-top">
                    <div className="flex flex-col gap-1 font-mono text-xs tabular-nums">
                      <div className="flex items-center gap-2">
                        <span
                          className={
                            node.activeSlot === 'A'
                              ? 'text-emerald-400 font-semibold'
                              : 'text-slate-500'
                          }
                        >
                          Slot A {node.activeSlot === 'A' ? '(Active)' : '(Backup)'}:
                        </span>
                        <span className="text-slate-200">{node.slotAVersion}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={
                            node.activeSlot === 'B'
                              ? 'text-emerald-400 font-semibold'
                              : 'text-slate-500'
                          }
                        >
                          Slot B {node.activeSlot === 'B' ? '(Active)' : '(Backup)'}:
                        </span>
                        <span className="text-slate-200">{node.slotBVersion}</span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 align-top">
                    {isRevoked ? (
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400">
                        <ShieldBan className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Revoked (CRL Blocked)</span>
                      </div>
                    ) : node.healthStatus === 'rolled_back' ? (
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
                        <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          Rolled Back ({node.lastRollbackMs ?? 142} ms)
                        </span>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Active · mTLS Verified</span>
                      </div>
                    )}
                    <div className="text-xs text-slate-400 mt-1 tabular-nums">
                      Last check-in: {node.lastSeen}
                    </div>
                  </td>

                  <td className="py-3.5 px-5 align-top text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectNode(node.id)}
                        aria-label={`Select ${node.id} for OTA update`}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                          isSelected
                            ? 'bg-sky-600 border-sky-500 text-white'
                            : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        {isSelected ? 'Targeted' : 'Select Target'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleCertStatus(node.id)}
                        aria-label={
                          isRevoked ? `Reinstate ${node.id}` : `Revoke ${node.id}`
                        }
                        className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                          isRevoked
                            ? 'bg-emerald-950/60 border-emerald-700/70 text-emerald-300 hover:bg-emerald-900/60'
                            : 'bg-rose-950/50 border-rose-800/70 text-rose-300 hover:bg-rose-900/60'
                        }`}
                      >
                        {isRevoked ? 'Reinstate' : 'Revoke'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
