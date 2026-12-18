import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  HardDrive,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { injectSingleByteTamper, sha256Hex } from '../simulation/crypto';
import type {
  EdgeNode,
  FirmwareRelease,
  OtaSimulationResult,
  PipelineStepStatus,
} from '../simulation/types';

interface OtaPipelineSectionProps {
  nodes: EdgeNode[];
  releases: FirmwareRelease[];
  selectedNodeId: string;
  selectedFirmwareId: string;
  injectLiveTamper: boolean;
  lastRun: OtaSimulationResult | null;
  onSelectNode: (nodeId: string) => void;
  onSelectFirmware: (firmwareId: string) => void;
  onToggleLiveTamper: (enabled: boolean) => void;
  onDeploy: () => void;
  onRunPresetTestCase: (testCase: 1 | 2 | 3) => void;
}

function StepStatusIcon({ status }: { status: PipelineStepStatus }) {
  if (status === 'passed') {
    return <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />;
  }
  if (status === 'failed') {
    return <XCircle className="h-4 w-4 text-rose-400 shrink-0" aria-hidden="true" />;
  }
  if (status === 'skipped') {
    return <AlertTriangle className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />;
  }
  return <Lock className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />;
}

export const OtaPipelineSection: React.FC<OtaPipelineSectionProps> = ({
  nodes,
  releases,
  selectedNodeId,
  selectedFirmwareId,
  injectLiveTamper,
  lastRun,
  onSelectNode,
  onSelectFirmware,
  onToggleLiveTamper,
  onDeploy,
  onRunPresetTestCase,
}) => {
  const targetNode = nodes.find((n) => n.id === selectedNodeId) ?? nodes[0];
  const selectedRelease =
    releases.find((r) => r.id === selectedFirmwareId) ?? releases[1] ?? releases[0];

  const previewPayload =
    injectLiveTamper && selectedRelease.releaseType !== 'tampered'
      ? injectSingleByteTamper(selectedRelease.payloadBody, 20).tamperedBody
      : selectedRelease.payloadBody;
  const previewComputedHash = sha256Hex(previewPayload);
  const previewHashMismatch = previewComputedHash !== selectedRelease.expectedSha256;

  return (
    <section
      id="ota-pipeline"
      aria-labelledby="ota-pipeline-heading"
      className="scroll-mt-20 rounded-lg border border-slate-800/90 bg-[#111A27]"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-800/90 px-5 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
            <h2 id="ota-pipeline-heading" className="font-display text-base font-semibold text-slate-100">
              Signed Firmware Release &amp; Verification Pipeline
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Update Authority (<span className="font-mono text-slate-300">server.py</span>) to Edge Agent (<span className="font-mono text-slate-300">device.py</span>) constant-time SHA-256 verification and atomic A/B swap
          </p>
        </div>

        {/* One-click hackathon test cases matching Section 8 of proposal */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 mr-1">Validation Suite:</span>
          <button
            type="button"
            onClick={() => onRunPresetTestCase(1)}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            Test Case 1: Valid OTA
          </button>
          <button
            type="button"
            onClick={() => onRunPresetTestCase(2)}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-rose-800/70 bg-rose-950/40 hover:bg-rose-900/50 text-rose-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            Test Case 2: Tampered
          </button>
          <button
            type="button"
            onClick={() => onRunPresetTestCase(3)}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-amber-700/70 bg-amber-950/40 hover:bg-amber-900/50 text-amber-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            Test Case 3: Faulty Rollback
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-800/90">
        {/* Left column: Release Authority Controls */}
        <div className="lg:col-span-5 p-5 space-y-5">
          <div>
            <label
              htmlFor="ota-target-node"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Target Industrial Edge Node
            </label>
            <select
              id="ota-target-node"
              value={targetNode.id}
              onChange={(e) => onSelectNode(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-[#0D1520] px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            >
              {nodes.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.id} — {node.name} ({node.certStatus === 'revoked' ? 'REVOKED' : `Slot ${node.activeSlot}`})
                </option>
              ))}
            </select>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xs font-medium text-slate-300 mb-1.5">
              Select Firmware Release Package
            </legend>
            <div className="space-y-2">
              {releases.map((rel) => {
                const isSelected = rel.id === selectedRelease.id;
                const typeLabel =
                  rel.releaseType === 'valid'
                    ? 'Signed Release'
                    : rel.releaseType === 'tampered'
                    ? 'Tampered Image'
                    : 'Faulty Health Image';
                const typeColor =
                  rel.releaseType === 'valid'
                    ? 'text-emerald-400'
                    : rel.releaseType === 'tampered'
                    ? 'text-rose-400'
                    : 'text-amber-400';

                return (
                  <label
                    key={rel.id}
                    className={`flex items-start gap-3 rounded-md border p-3 cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-sky-500/80 bg-sky-950/25'
                        : 'border-slate-800 bg-[#0D1520] hover:border-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="firmware-release"
                      value={rel.id}
                      checked={isSelected}
                      onChange={() => onSelectFirmware(rel.id)}
                      className="mt-0.5 accent-sky-500"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-100">
                          {rel.version}
                        </span>
                        <span className={`text-xs font-medium ${typeColor}`}>
                          {typeLabel}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-slate-300 mt-0.5">
                        {rel.title}
                      </div>
                      <div className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {rel.notes}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Interactive 1-byte MitM tamper simulator toggle */}
          <div className="rounded-md border border-slate-800 bg-[#0D1520] p-3.5 space-y-2.5">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={injectLiveTamper || selectedRelease.releaseType === 'tampered'}
                disabled={selectedRelease.releaseType === 'tampered'}
                onChange={(e) => onToggleLiveTamper(e.target.checked)}
                className="mt-0.5 accent-rose-500"
              />
              <div className="text-xs">
                <span className="font-medium text-slate-200">
                  Simulate MitM 1-Byte Payload Modification
                </span>
                <p className="text-slate-400 mt-0.5">
                  {selectedRelease.releaseType === 'tampered'
                    ? 'Pre-injected 1-byte modification active on v2.2.0-tampered.'
                    : 'Flips 1 bit in transit to verify constant-time SHA-256 rejection.'}
                </p>
              </div>
            </label>

            <div className="border-t border-slate-800/80 pt-2.5 space-y-1 font-mono text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Signed SHA-256:</span>
                <span className="text-slate-200 truncate max-w-[240px]">
                  {selectedRelease.expectedSha256}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Transit SHA-256:</span>
                <span
                  className={`truncate max-w-[240px] ${
                    previewHashMismatch ? 'text-rose-400 font-semibold' : 'text-emerald-400'
                  }`}
                >
                  {previewComputedHash}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">HMAC Signature:</span>
                <span className="text-slate-400 truncate max-w-[240px]">
                  {selectedRelease.hmacSignature}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onDeploy}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-sky-600 hover:bg-sky-500 text-white transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Deploy &amp; Verify Firmware
          </button>
        </div>

        {/* Right column: Verification Pipeline & Dual-Partition Flash Inspector */}
        <div className="lg:col-span-7 p-5 space-y-5">
          {/* Dual-Partition Flash Inspector for selected target node */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <HardDrive className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-slate-200">
                  Target Flash Memory Layout — <span className="font-mono text-sky-300">{targetNode.id}</span>
                </h3>
              </div>
              <span className="text-xs text-slate-400">
                Dual-Partition Atomic A/B Bootloader
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['A', 'B'] as const).map((slot) => {
                const isActive = targetNode.activeSlot === slot;
                const version = slot === 'A' ? targetNode.slotAVersion : targetNode.slotBVersion;
                const hash = slot === 'A' ? targetNode.slotAHash : targetNode.slotBHash;
                return (
                  <div
                    key={slot}
                    className={`rounded-md border p-3.5 ${
                      isActive
                        ? 'border-emerald-600/60 bg-emerald-950/20'
                        : 'border-slate-800 bg-[#0D1520]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-100">
                        Partition Slot {slot}
                      </span>
                      <span
                        className={`text-xs font-medium ${
                          isActive ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                      >
                        {isActive ? 'Active Boot' : 'Standby / Backup'}
                      </span>
                    </div>
                    <div className="mt-2 font-mono text-lg font-semibold text-slate-50 tabular-nums">
                      {version}
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-slate-400 truncate">
                      SHA-256: {hash}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pipeline Execution Trace */}
          <div className="border-t border-slate-800/90 pt-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-slate-200">
                  Verification &amp; Bootloader Execution Trace
                </h3>
              </div>
              {lastRun && (
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {lastRun.nodeId} · {lastRun.timestamp}
                </span>
              )}
            </div>

            {!lastRun ? (
              <div className="rounded-md border border-dashed border-slate-800 bg-[#0D1520] p-6 text-center space-y-2">
                <p className="text-sm font-medium text-slate-200">
                  Ready to verify signed OTA firmware
                </p>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Choose a target node and firmware release on the left, or run one of the 3 hackathon validation test cases above to inspect live SHA-256 verification and A/B partition behavior.
                </p>
              </div>
            ) : (
              <div className="space-y-3" data-testid="pipeline-result">
                {/* Outcome summary banner (all-around hairline border, explicit icon + text, no border-l-4) */}
                <div
                  className={`rounded-md border p-3.5 flex items-start gap-3 ${
                    lastRun.outcome === 'UPDATED'
                      ? 'border-emerald-700/70 bg-emerald-950/25'
                      : lastRun.outcome === 'ROLLED_BACK'
                      ? 'border-amber-700/70 bg-amber-950/25'
                      : 'border-rose-700/70 bg-rose-950/25'
                  }`}
                >
                  {lastRun.outcome === 'UPDATED' ? (
                    <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : lastRun.outcome === 'ROLLED_BACK' ? (
                    <RotateCcw className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-100">
                        {lastRun.outcome === 'UPDATED' &&
                          `Update Committed — ${lastRun.nodeId} now running ${lastRun.activeVersionAfter} on Slot ${lastRun.activePartitionAfter}`}
                        {lastRun.outcome === 'REJECTED_TAMPERED' &&
                          `Tampered Payload Rejected — Flash memory untouched on ${lastRun.nodeId}`}
                        {lastRun.outcome === 'REJECTED_REVOKED' &&
                          `mTLS Handshake Blocked — ${lastRun.nodeId} certificate revoked`}
                        {lastRun.outcome === 'ROLLED_BACK' &&
                          `Automatic Rollback Executed (${lastRun.rollbackLatencyMs} ms) — ${lastRun.nodeId} restored to ${lastRun.activeVersionAfter}`}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{lastRun.reason}</p>
                  </div>
                </div>

                {/* 5-step trace list */}
                <ol className="divide-y divide-slate-800/80 rounded-md border border-slate-800 bg-[#0D1520]">
                  {lastRun.steps.map((step, idx) => (
                    <li key={step.key} className="flex items-start gap-3 px-4 py-2.5">
                      <div className="mt-0.5">
                        <StepStatusIcon status={step.status} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-200">
                            {idx + 1}. {step.label}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                            {step.status === 'skipped' ? 'skipped' : `${step.durationMs} ms`}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                          {step.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
