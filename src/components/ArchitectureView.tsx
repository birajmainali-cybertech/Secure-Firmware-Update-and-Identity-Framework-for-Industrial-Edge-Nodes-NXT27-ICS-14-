import React from 'react';
import { ArrowLeft, ExternalLink, FileCheck2, Lock, Shield, ShieldAlert } from 'lucide-react';

interface ArchitectureViewProps {
  onBackToConsole: () => void;
}

const METHODOLOGY_STEPS = [
  {
    step: '01',
    title: 'Device Identity & CA Registration',
    description:
      'Each industrial edge node generates a unique keypair and receives a per-device X.509 certificate signed by the local Certificate Authority (CA), eliminating shared default credentials.',
  },
  {
    step: '02',
    title: 'Mutual TLS (mTLS) Transport',
    description:
      'Encrypted, mutually authenticated TLS channels bind edge nodes and the release authority. MQTT over mTLS carries device telemetry while HTTPS serves signed firmware binaries.',
  },
  {
    step: '03',
    title: 'Protected Firmware Signing',
    description:
      'Firmware release images are hashed (SHA-256) and signed with an isolated pipeline private key inside the Update Authority (server.py), keeping signing keys off factory floor nodes.',
  },
  {
    step: '04',
    title: 'Staging & Signature Verification',
    description:
      'The edge node agent (device.py) validates the SHA-256 digest and signature via constant-time comparison before touching flash memory, writing valid images strictly to the standby A/B slot.',
  },
  {
    step: '05',
    title: 'Post-Boot Health Check & Auto-Rollback',
    description:
      'After booting into the secondary partition, watchdog and telemetry probes verify nominal operation. Any failure triggers an automatic bootloader rollback to the last verified partition.',
  },
  {
    step: '06',
    title: 'Fleet Dashboard & CRL Revocation',
    description:
      'Operators monitor active firmware versions, check-in health, and rollback metrics, with on-demand X.509 certificate revocation to isolate compromised or decommissioned nodes.',
  },
];

const THREAT_MATRIX = [
  {
    threat: 'Man-in-the-Middle (MitM) Tampering',
    impact:
      'Malicious code injected into transit firmware to falsify sensor measurements or open backdoors.',
    mitigation:
      'End-to-end encryption via mutual TLS (mTLS) combined with SHA-256 digest and constant-time cryptographic signature validation before flash write.',
  },
  {
    threat: 'Device Spoofing / Impersonation',
    impact:
      'Unauthorized hardware connects to the control network using shared default passwords.',
    mitigation:
      'Unique per-device X.509 certificates issued by the local CA with on-demand Certificate Revocation List (CRL) enforcement.',
  },
  {
    threat: 'Corrupted or Faulty Update',
    impact:
      'Power loss or buggy firmware leaves critical edge sensors permanently unresponsive (bricked).',
    mitigation:
      'Atomic dual-partition (A/B) updates paired with automated post-boot health checks and instant bootloader rollback.',
  },
];

const REFERENCE_PYTHON_SNIPPET = `# Core Prototype Verification Logic (device.py / server.py)
import hashlib, hmac

def verify_and_apply_firmware(image_bytes, signature, public_key_hash, backup_partition):
    # Step 1: Verify payload integrity before touching flash memory
    computed_hash = hashlib.sha256(image_bytes).hexdigest()
    if not hmac.compare_digest(computed_hash, public_key_hash):
        return {"status": "REJECTED", "reason": "Tampered firmware image detected"}

    # Step 2: Simulate dual-partition write and post-boot health check
    health_ok = run_post_boot_health_check()
    if not health_ok:
        return {"status": "ROLLED_BACK", "active_partition": backup_partition}

    return {"status": "UPDATED", "active_partition": "secondary"}`;

export const ArchitectureView: React.FC<ArchitectureViewProps> = ({ onBackToConsole }) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800/90 pb-5">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-50">
            Architecture &amp; Threat Model Reference
          </h1>
          <p className="text-sm text-slate-400">
            Challenge PS 14 · NXT27-ICS-14 · Lead Developer: Biraj Mainali · Industrial Cybersecurity (ICS)
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <a
            href="/assets/aistudio/Secure_Firmware_Update_and_Identity_Framework_-_NXT27-ICS-14_1f56f7ed.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition-colors whitespace-nowrap"
          >
            <FileCheck2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            Technical Proposal PDF
            <ExternalLink className="h-3 w-3 text-slate-400" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={onBackToConsole}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-sky-600 hover:bg-sky-500 text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Console
          </button>
        </div>
      </div>

      {/* 6-Step Workflow */}
      <section aria-labelledby="workflow-heading" className="space-y-3">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-sky-400" aria-hidden="true" />
          <h2 id="workflow-heading" className="font-display text-base font-semibold text-slate-100">
            Six-Step Cryptographic OTA &amp; Identity Workflow
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {METHODOLOGY_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-lg border border-slate-800/90 bg-[#111A27] p-4 space-y-2"
            >
              <div className="font-mono text-xs font-semibold text-sky-400">
                Step {item.step}
              </div>
              <h3 className="text-sm font-semibold text-slate-100">{item.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Threat Model & Risk Mitigation Matrix */}
      <section
        aria-labelledby="threat-matrix-heading"
        className="rounded-lg border border-slate-800/90 bg-[#111A27]"
      >
        <div className="flex items-center gap-2 border-b border-slate-800/90 px-5 py-4">
          <ShieldAlert className="h-4 w-4 text-amber-400" aria-hidden="true" />
          <h2 id="threat-matrix-heading" className="font-display text-base font-semibold text-slate-100">
            Threat Model &amp; Risk Mitigation Matrix
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800/90 text-xs font-medium text-slate-400">
                <th className="py-3 px-5">Threat Scenario</th>
                <th className="py-3 px-4">Potential Operational Impact</th>
                <th className="py-3 px-5">Mitigation Implemented in Prototype</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {THREAT_MATRIX.map((row) => (
                <tr key={row.threat}>
                  <td className="py-3.5 px-5 font-semibold text-slate-100 whitespace-nowrap align-top">
                    {row.threat}
                  </td>
                  <td className="py-3.5 px-4 text-slate-300 align-top max-w-sm">
                    {row.impact}
                  </td>
                  <td className="py-3.5 px-5 text-slate-300 align-top max-w-md">
                    {row.mitigation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Architecture Separation + Reference Code + Prototype Scope Boundaries */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          aria-labelledby="reference-code-heading"
          className="lg:col-span-7 rounded-lg border border-slate-800/90 bg-[#111A27] p-5 space-y-3"
        >
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-sky-400" aria-hidden="true" />
            <h2 id="reference-code-heading" className="font-display text-base font-semibold text-slate-100">
              Reference Verification Logic (server.py / device.py)
            </h2>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            The interactive simulator in this dashboard runs the exact deterministic SHA-256 + constant-time HMAC verification and dual-partition rollback sequence modeled in the technical proposal:
          </p>
          <pre className="overflow-x-auto rounded-md border border-slate-800 bg-[#0B111B] p-4 font-mono text-xs text-slate-200 leading-relaxed">
            <code>{REFERENCE_PYTHON_SNIPPET}</code>
          </pre>
        </section>

        <section
          aria-labelledby="scope-boundaries-heading"
          className="lg:col-span-5 rounded-lg border border-slate-800/90 bg-[#111A27] p-5 space-y-4"
        >
          <h2 id="scope-boundaries-heading" className="font-display text-base font-semibold text-slate-100">
            Prototype Scope &amp; Threat Boundaries
          </h2>
          <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
            <p>
              <strong className="text-slate-100">Hackathon Simulation Scope:</strong> This web console simulates the Update Authority (<span className="font-mono">server.py</span>), Local CA, and Edge Node Agents (<span className="font-mono">device.py</span>) in browser memory using real SHA-256 and HMAC-SHA256 digest verification.
            </p>
            <p>
              <strong className="text-slate-100">Tested Threat Model Only:</strong> KPI targets (100% tampered rejection and automated rollback) apply strictly to the tested software threat model and must not be presented as certified industrial hardware guarantees.
            </p>
            <p>
              <strong className="text-slate-100">Production Hardening Path:</strong> Production OT deployments extend software X.509 storage to hardware TPM 2.0 / HSM secure elements, physical flash write protection, delta binary patches over LoRaWAN/NB-IoT, and IEC 62443 audit export.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
