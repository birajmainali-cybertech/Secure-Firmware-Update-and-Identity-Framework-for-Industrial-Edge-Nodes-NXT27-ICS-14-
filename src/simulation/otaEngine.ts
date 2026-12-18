import {
  constantTimeEqual,
  hmacSha256Hex,
  injectSingleByteTamper,
  issueDeviceCertificate,
  sha256Hex,
} from './crypto';
import type {
  AuditEvent,
  EdgeNode,
  FirmwareRelease,
  KpiMetrics,
  OtaSimulationResult,
  PartitionSlot,
  PipelineStep,
  SimulatorState,
} from './types';

// Protected release-pipeline HMAC signing key held exclusively by server.py (Update Authority)
const RELEASE_SIGNING_SECRET = 'NXT27-ICS-14-OFFLINE-HSM-RELEASE-KEY-2026';

export function buildSignedManifestSignature(version: string, expectedSha256: string): string {
  return hmacSha256Hex(RELEASE_SIGNING_SECRET, `${version}:${expectedSha256}`);
}

export function createFirmwareReleases(): FirmwareRelease[] {
  const v210Body =
    'NXT27_FW_IMG::v2.1.0::BUILD=20261201::SUBSYS=TLS13+MODBUS_GUARD::BOOT_CRC=OK::HEALTH_PROBE=NOMINAL';
  const v210Hash = sha256Hex(v210Body);

  const v220Body =
    'NXT27_FW_IMG::v2.2.0::BUILD=20261215::SUBSYS=MTLS_ROTATE+IEC62443_AUDIT::BOOT_CRC=OK::HEALTH_PROBE=NOMINAL';
  const v220Hash = sha256Hex(v220Body);

  // Tampered image: carries v2.2.0 signed manifest digest & signature, but 1 byte altered in transit (MitM)
  const { tamperedBody: tamperedV220Body, tamperedOffset } = injectSingleByteTamper(v220Body, 38);
  const tamperedActualHash = sha256Hex(tamperedV220Body);

  // Faulty image: validly signed by release pipeline, but fails post-boot sensor watchdog check
  const v221FaultyBody =
    'NXT27_FW_IMG::v2.2.1-faulty::BUILD=20261217::SUBSYS=ADC_DMA_V3::WATCHDOG_REGRESSION=FAIL::HEALTH_PROBE=ERR_TIMEOUT';
  const v221FaultyHash = sha256Hex(v221FaultyBody);

  return [
    {
      id: 'fw-v2.1.0',
      version: 'v2.1.0',
      title: 'LTS Baseline Telemetry & mTLS Stack',
      releaseType: 'valid',
      payloadBody: v210Body,
      expectedSha256: v210Hash,
      actualSha256: v210Hash,
      hmacSignature: buildSignedManifestSignature('v2.1.0', v210Hash),
      sizeKb: 412,
      healthCheckPass: true,
      releasedAt: '2026-12-01 08:30 UTC',
      notes: 'Verified stable baseline image with mTLS 1.3 client auth and deterministic Modbus/OPC-UA frame guard.',
    },
    {
      id: 'fw-v2.2.0',
      version: 'v2.2.0',
      title: 'Signed Security Patch & Cert Rotation',
      releaseType: 'valid',
      payloadBody: v220Body,
      expectedSha256: v220Hash,
      actualSha256: v220Hash,
      hmacSignature: buildSignedManifestSignature('v2.2.0', v220Hash),
      sizeKb: 428,
      healthCheckPass: true,
      releasedAt: '2026-12-15 14:10 UTC',
      notes: 'Adds automated X.509 session key rotation and IEC 62443 audit telemetry compression.',
    },
    {
      id: 'fw-v2.2.0-tampered',
      version: 'v2.2.0-tampered',
      title: 'MitM Modified Payload (1-Byte Injection)',
      releaseType: 'tampered',
      payloadBody: tamperedV220Body,
      expectedSha256: v220Hash,
      actualSha256: tamperedActualHash,
      hmacSignature: buildSignedManifestSignature('v2.2.0', v220Hash),
      sizeKb: 428,
      healthCheckPass: true,
      releasedAt: '2026-12-17 09:05 UTC',
      notes: `Simulates a Man-in-the-Middle injection flipping 1 byte at offset ${tamperedOffset}. Must be 100% rejected before flash write.`,
      tamperedByteOffset: tamperedOffset,
    },
    {
      id: 'fw-v2.2.1-faulty',
      version: 'v2.2.1-faulty',
      title: 'Signed Faulty Driver (Post-Boot Watchdog Fail)',
      releaseType: 'faulty',
      payloadBody: v221FaultyBody,
      expectedSha256: v221FaultyHash,
      actualSha256: v221FaultyHash,
      hmacSignature: buildSignedManifestSignature('v2.2.1-faulty', v221FaultyHash),
      sizeKb: 436,
      healthCheckPass: false,
      releasedAt: '2026-12-17 09:15 UTC',
      notes: 'Validly signed release containing a simulated post-boot ADC watchdog fault; tests automatic A/B partition rollback.',
    },
  ];
}

function createInitialNodes(releases: FirmwareRelease[]): EdgeNode[] {
  const v210 = releases.find((r) => r.version === 'v2.1.0')!;

  const specs: Array<{
    id: string;
    name: string;
    deviceType: EdgeNode['deviceType'];
    zone: string;
    ipAddress: string;
    issuedAt: string;
    activeSlot: PartitionSlot;
    slotAVersion: string;
    slotBVersion: string;
    uptimeSeconds: number;
    lastSeen: string;
  }> = [
    {
      id: 'EDGE-NODE-01',
      name: 'Boiler Pressure Sensor',
      deviceType: 'Sensor',
      zone: 'Thermal Plant · Zone A',
      ipAddress: '10.24.10.11',
      issuedAt: '2026-12-01T08:00:00Z',
      activeSlot: 'A',
      slotAVersion: 'v2.1.0',
      slotBVersion: 'v2.0.4',
      uptimeSeconds: 1382400,
      lastSeen: '2s ago',
    },
    {
      id: 'EDGE-NODE-02',
      name: 'Assembly Line PLC',
      deviceType: 'PLC',
      zone: 'Robotic Cell · Bay 3',
      ipAddress: '10.24.14.22',
      issuedAt: '2026-12-01T08:05:00Z',
      activeSlot: 'A',
      slotAVersion: 'v2.1.0',
      slotBVersion: 'v2.0.4',
      uptimeSeconds: 1381920,
      lastSeen: '4s ago',
    },
    {
      id: 'EDGE-NODE-03',
      name: 'Substation Telemetry Node',
      deviceType: 'Telemetry',
      zone: 'Grid Switchgear · North',
      ipAddress: '10.24.18.35',
      issuedAt: '2026-12-01T08:12:00Z',
      activeSlot: 'B',
      slotAVersion: 'v2.0.4',
      slotBVersion: 'v2.1.0',
      uptimeSeconds: 942100,
      lastSeen: '1s ago',
    },
  ];

  const v204Hash = sha256Hex('NXT27_FW_IMG::v2.0.4::LEGACY_BACKUP');

  return specs.map((spec) => {
    const cert = issueDeviceCertificate(spec.id, spec.name, spec.issuedAt);
    return {
      id: spec.id,
      name: spec.name,
      deviceType: spec.deviceType,
      zone: spec.zone,
      ipAddress: spec.ipAddress,
      certId: cert.certId,
      certFingerprint: cert.certFingerprint,
      certIssuer: cert.certIssuer,
      certIssuedAt: spec.issuedAt,
      certStatus: 'active',
      activeSlot: spec.activeSlot,
      slotAVersion: spec.slotAVersion,
      slotBVersion: spec.slotBVersion,
      slotAHash: spec.slotAVersion === 'v2.1.0' ? v210.expectedSha256 : v204Hash,
      slotBHash: spec.slotBVersion === 'v2.1.0' ? v210.expectedSha256 : v204Hash,
      healthStatus: 'healthy',
      uptimeSeconds: spec.uptimeSeconds,
      lastSeen: spec.lastSeen,
    };
  });
}

export function createInitialState(): SimulatorState {
  const releases = createFirmwareReleases();
  const nodes = createInitialNodes(releases);

  const initialLog: AuditEvent[] = [
    {
      id: 'EVT-0003',
      timestamp: '09:18:42.104',
      nodeId: 'EDGE-NODE-03',
      category: 'identity',
      severity: 'info',
      title: 'mTLS telemetry check-in verified',
      detail: `X.509 client cert ${nodes[2].certId} validated against local CA; active partition Slot B (v2.1.0).`,
      digestPreview: nodes[2].certFingerprint.slice(0, 23),
    },
    {
      id: 'EVT-0002',
      timestamp: '09:15:10.418',
      nodeId: 'EDGE-NODE-02',
      category: 'verification',
      severity: 'success',
      title: 'Baseline firmware v2.1.0 verified',
      detail: 'SHA-256 manifest digest and HMAC-SHA256 release signature verified on Slot A.',
      digestPreview: releases[0].expectedSha256.slice(0, 16),
    },
    {
      id: 'EVT-0001',
      timestamp: '09:10:04.009',
      nodeId: 'EDGE-NODE-01',
      category: 'identity',
      severity: 'info',
      title: 'Device provisioned with local CA',
      detail: `Issued unique X.509 certificate ${nodes[0].certId} for Boiler Pressure Sensor (10.24.10.11).`,
      digestPreview: nodes[0].certFingerprint.slice(0, 23),
    },
  ];

  const kpis: KpiMetrics = {
    signedUpdatesApplied: 3,
    rolloutAttempts: 3,
    updateSuccessRate: 100,
    tamperedAttempted: 0,
    tamperedRejected: 0,
    tamperRejectionRate: 100,
    automaticRollbacks: 0,
    lastRollbackMs: null,
  };

  return {
    nodes,
    releases,
    auditLog: initialLog,
    kpis,
    lastRun: null,
    nextNodeSequence: 4,
    nextEventSequence: 4,
  };
}

function formatClockTime(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  const ms = String(date.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

function makeEventId(seq: number): string {
  return `EVT-${String(seq).padStart(4, '0')}`;
}

function computeSuccessRate(successfulUpdates: number, rolloutAttempts: number): number {
  if (rolloutAttempts <= 0) return 100;
  return Math.round((successfulUpdates / rolloutAttempts) * 1000) / 10;
}

function computeTamperRate(tamperedRejected: number, tamperedAttempted: number): number {
  if (tamperedAttempted <= 0) return 100;
  return Math.round((tamperedRejected / tamperedAttempted) * 1000) / 10;
}

export interface ProvisionNodeInput {
  name: string;
  deviceType: EdgeNode['deviceType'];
  zone: string;
  customId?: string;
}

export function provisionEdgeNode(
  state: SimulatorState,
  input: ProvisionNodeInput,
  now = new Date()
): SimulatorState {
  const trimmedName = input.name.trim();
  const trimmedZone = input.zone.trim() || 'Plant Floor · Zone B';
  if (!trimmedName) {
    return state;
  }

  const seq = state.nextNodeSequence;
  const nodeId =
    input.customId && input.customId.trim().length > 0
      ? input.customId.trim().toUpperCase()
      : `EDGE-NODE-${String(seq).padStart(2, '0')}`;

  if (state.nodes.some((n) => n.id === nodeId)) {
    return state;
  }

  const issuedAt = now.toISOString();
  const cert = issueDeviceCertificate(nodeId, trimmedName, issuedAt);
  const v210 = state.releases.find((r) => r.version === 'v2.1.0') ?? state.releases[0];
  const v204Hash = sha256Hex('NXT27_FW_IMG::v2.0.4::LEGACY_BACKUP');

  const newNode: EdgeNode = {
    id: nodeId,
    name: trimmedName,
    deviceType: input.deviceType,
    zone: trimmedZone,
    ipAddress: `10.24.${10 + seq * 2}.${10 + seq * 7}`,
    certId: cert.certId,
    certFingerprint: cert.certFingerprint,
    certIssuer: cert.certIssuer,
    certIssuedAt: issuedAt,
    certStatus: 'active',
    activeSlot: 'A',
    slotAVersion: v210.version,
    slotBVersion: 'v2.0.4',
    slotAHash: v210.expectedSha256,
    slotBHash: v204Hash,
    healthStatus: 'healthy',
    uptimeSeconds: 120,
    lastSeen: 'just now',
  };

  const evt: AuditEvent = {
    id: makeEventId(state.nextEventSequence),
    timestamp: formatClockTime(now),
    nodeId,
    category: 'identity',
    severity: 'success',
    title: 'Edge node provisioned & CA certificate issued',
    detail: `Registered ${trimmedName} (${input.deviceType}) in ${trimmedZone} with X.509 certificate ${cert.certId}.`,
    digestPreview: cert.certFingerprint.slice(0, 23),
  };

  return {
    ...state,
    nodes: [...state.nodes, newNode],
    auditLog: [evt, ...state.auditLog],
    nextNodeSequence: seq + 1,
    nextEventSequence: state.nextEventSequence + 1,
  };
}

export function toggleNodeCertificateStatus(
  state: SimulatorState,
  nodeId: string,
  now = new Date()
): SimulatorState {
  const target = state.nodes.find((n) => n.id === nodeId);
  if (!target) return state;

  const isRevoking = target.certStatus === 'active';
  const nextCertStatus: EdgeNode['certStatus'] = isRevoking ? 'revoked' : 'active';
  const timestamp = formatClockTime(now);

  const updatedNodes = state.nodes.map((node) => {
    if (node.id !== nodeId) return node;
    return {
      ...node,
      certStatus: nextCertStatus,
      revokedAt: isRevoking ? timestamp : undefined,
      healthStatus: isRevoking ? ('revoked' as const) : ('healthy' as const),
      lastSeen: isRevoking ? 'mTLS blocked' : 'just now',
    };
  });

  const evt: AuditEvent = {
    id: makeEventId(state.nextEventSequence),
    timestamp,
    nodeId,
    category: isRevoking ? 'alert' : 'identity',
    severity: isRevoking ? 'warning' : 'success',
    title: isRevoking
      ? `Certificate ${target.certId} revoked by Local CA`
      : `Certificate ${target.certId} reinstated by Local CA`,
    detail: isRevoking
      ? `${target.name} added to CRL. All mTLS telemetry & OTA firmware downloads are now blocked.`
      : `${target.name} removed from CRL. Mutual TLS authentication and OTA channels restored.`,
    digestPreview: target.certFingerprint.slice(0, 23),
  };

  return {
    ...state,
    nodes: updatedNodes,
    auditLog: [evt, ...state.auditLog],
    nextEventSequence: state.nextEventSequence + 1,
  };
}

export interface DeployFirmwareOptions {
  injectByteTamper?: boolean;
  tamperOffset?: number;
  simulatedRollbackMs?: number;
}

/**
 * Core deterministic OTA verification & A/B partition execution engine.
 * Mirrors verify_and_apply_firmware() in device.py / server.py:
 *   1. Enforce Local CA & mTLS certificate status (rejects revoked devices).
 *   2. Compute SHA-256 over image bytes and verify signed release digest via constant-time compare.
 *   3. Write verified binary strictly to standby partition (never active slot).
 *   4. Simulate reboot & post-boot health check.
 *   5. Commit partition swap if healthy, or execute automatic rollback to backup slot.
 */
export function executeFirmwareUpdate(
  state: SimulatorState,
  nodeId: string,
  firmwareId: string,
  options: DeployFirmwareOptions = {},
  now = new Date()
): SimulatorState {
  const node = state.nodes.find((n) => n.id === nodeId);
  const release = state.releases.find((r) => r.id === firmwareId);
  if (!node || !release) return state;

  const timestamp = formatClockTime(now);
  const activePartitionBefore = node.activeSlot;
  const standbySlot: PartitionSlot = activePartitionBefore === 'A' ? 'B' : 'A';
  const activeVersionBefore =
    activePartitionBefore === 'A' ? node.slotAVersion : node.slotBVersion;

  // Step 1: mTLS & Local CA CRL verification
  if (node.certStatus === 'revoked') {
    const steps: PipelineStep[] = [
      {
        key: 'mtls_cert',
        label: 'mTLS & Local CA Check',
        detail: `REJECTED: Certificate ${node.certId} is on the Local CA revocation list (revoked ${node.revokedAt ?? 'previously'}).`,
        status: 'failed',
        durationMs: 9,
      },
      {
        key: 'sha256_sig',
        label: 'SHA-256 & Signature Verify',
        detail: 'Skipped — mTLS handshake terminated before payload transfer.',
        status: 'skipped',
        durationMs: 0,
      },
      {
        key: 'ab_stage',
        label: 'Secondary Partition Stage',
        detail: 'Flash memory untouched.',
        status: 'skipped',
        durationMs: 0,
      },
      {
        key: 'reboot_health',
        label: 'Reboot & Health Probe',
        detail: 'Skipped.',
        status: 'skipped',
        durationMs: 0,
      },
      {
        key: 'commit_or_rollback',
        label: 'Commit / Auto-Rollback',
        detail: `Device remains isolated on Slot ${activePartitionBefore} (${activeVersionBefore}).`,
        status: 'skipped',
        durationMs: 0,
      },
    ];

    const result: OtaSimulationResult = {
      outcome: 'REJECTED_REVOKED',
      nodeId: node.id,
      firmwareId: release.id,
      firmwareVersion: release.version,
      steps,
      computedSha256: release.actualSha256,
      expectedSha256: release.expectedSha256,
      signatureValid: false,
      partitionWritten: null,
      activePartitionBefore,
      activePartitionAfter: activePartitionBefore,
      activeVersionBefore,
      activeVersionAfter: activeVersionBefore,
      reason: `Certificate ${node.certId} is revoked; update channel blocked by mTLS gate.`,
      timestamp,
    };

    const evt: AuditEvent = {
      id: makeEventId(state.nextEventSequence),
      timestamp,
      nodeId: node.id,
      category: 'alert',
      severity: 'warning',
      title: `OTA blocked for revoked node ${node.id}`,
      detail: `Rejected push of ${release.version}: X.509 cert ${node.certId} is revoked on Local CA CRL.`,
      digestPreview: node.certFingerprint.slice(0, 23),
    };

    return {
      ...state,
      auditLog: [evt, ...state.auditLog],
      lastRun: result,
      nextEventSequence: state.nextEventSequence + 1,
    };
  }

  // Step 2: Compute SHA-256 over received payload bytes (apply optional live 1-byte MitM tamper)
  let payloadToVerify = release.payloadBody;
  let liveTamperOffset: number | undefined = release.tamperedByteOffset;
  if (options.injectByteTamper && release.releaseType !== 'tampered') {
    const injected = injectSingleByteTamper(release.payloadBody, options.tamperOffset ?? 20);
    payloadToVerify = injected.tamperedBody;
    liveTamperOffset = injected.tamperedOffset;
  }

  const computedSha256 = sha256Hex(payloadToVerify);
  const expectedSha256 = release.expectedSha256;

  // Verify both constant-time payload hash match and release-pipeline HMAC signature
  const hashMatches = constantTimeEqual(computedSha256, expectedSha256);
  const expectedSig = buildSignedManifestSignature(
    release.releaseType === 'tampered' ? 'v2.2.0' : release.version,
    computedSha256
  );
  const signatureValid = hashMatches && constantTimeEqual(expectedSig, release.hmacSignature);

  if (!signatureValid) {
    const steps: PipelineStep[] = [
      {
        key: 'mtls_cert',
        label: 'mTLS & Local CA Check',
        detail: `Verified X.509 certificate ${node.certId} against Local Root CA.`,
        status: 'passed',
        durationMs: 14,
      },
      {
        key: 'sha256_sig',
        label: 'SHA-256 & Signature Verify',
        detail: `TAMPER DETECTED${liveTamperOffset !== undefined ? ` (byte offset ${liveTamperOffset})` : ''}: computed SHA-256 ${computedSha256.slice(0, 12)}... != signed ${expectedSha256.slice(0, 12)}...`,
        status: 'failed',
        durationMs: 18,
      },
      {
        key: 'ab_stage',
        label: 'Secondary Partition Stage',
        detail: `ABORTED BEFORE WRITE: Flash Slot ${standbySlot} and active Slot ${activePartitionBefore} were never modified.`,
        status: 'skipped',
        durationMs: 0,
      },
      {
        key: 'reboot_health',
        label: 'Reboot & Health Probe',
        detail: 'Skipped to prevent unverified code execution.',
        status: 'skipped',
        durationMs: 0,
      },
      {
        key: 'commit_or_rollback',
        label: 'Commit / Auto-Rollback',
        detail: `Image discarded. Node continues uninterrupted on Slot ${activePartitionBefore} (${activeVersionBefore}).`,
        status: 'passed',
        durationMs: 4,
      },
    ];

    const tamperedAttempted = state.kpis.tamperedAttempted + 1;
    const tamperedRejected = state.kpis.tamperedRejected + 1;

    const result: OtaSimulationResult = {
      outcome: 'REJECTED_TAMPERED',
      nodeId: node.id,
      firmwareId: release.id,
      firmwareVersion: options.injectByteTamper ? `${release.version} (1-byte modified)` : release.version,
      steps,
      computedSha256,
      expectedSha256,
      signatureValid: false,
      partitionWritten: null,
      activePartitionBefore,
      activePartitionAfter: activePartitionBefore,
      activeVersionBefore,
      activeVersionAfter: activeVersionBefore,
      reason: 'Tampered firmware image detected via constant-time SHA-256 & HMAC signature mismatch; rejected prior to flash write.',
      timestamp,
    };

    const evt: AuditEvent = {
      id: makeEventId(state.nextEventSequence),
      timestamp,
      nodeId: node.id,
      category: 'alert',
      severity: 'critical',
      title: `Tampered firmware ${result.firmwareVersion} rejected`,
      detail: `Constant-time SHA-256 verification failed before flash write. Slot ${activePartitionBefore} (${activeVersionBefore}) preserved.`,
      digestPreview: `got ${computedSha256.slice(0, 12)} != exp ${expectedSha256.slice(0, 12)}`,
    };

    return {
      ...state,
      auditLog: [evt, ...state.auditLog],
      kpis: {
        ...state.kpis,
        tamperedAttempted,
        tamperedRejected,
        tamperRejectionRate: computeTamperRate(tamperedRejected, tamperedAttempted),
      },
      lastRun: result,
      nextEventSequence: state.nextEventSequence + 1,
    };
  }

  // Step 3: Write verified image to secondary A/B partition
  const abStageStep: PipelineStep = {
    key: 'ab_stage',
    label: 'Secondary Partition Stage',
    detail: `Wrote ${release.sizeKb} KB verified image (${release.version}) to standby Slot ${standbySlot}. Backup Slot ${activePartitionBefore} preserved.`,
    status: 'passed',
    durationMs: 42,
  };

  // Step 4: Reboot into standby partition and run post-boot health check
  if (!release.healthCheckPass) {
    const rollbackLatencyMs = options.simulatedRollbackMs ?? 142;

    const steps: PipelineStep[] = [
      {
        key: 'mtls_cert',
        label: 'mTLS & Local CA Check',
        detail: `Verified X.509 certificate ${node.certId} against Local Root CA.`,
        status: 'passed',
        durationMs: 12,
      },
      {
        key: 'sha256_sig',
        label: 'SHA-256 & Signature Verify',
        detail: `SHA-256 (${computedSha256.slice(0, 12)}...) & HMAC release signature verified.`,
        status: 'passed',
        durationMs: 16,
      },
      abStageStep,
      {
        key: 'reboot_health',
        label: 'Reboot & Health Probe',
        detail: `Booted Slot ${standbySlot} (${release.version}) — post-boot sensor watchdog & telemetry check FAILED (ERR_TIMEOUT).`,
        status: 'failed',
        durationMs: 84,
      },
      {
        key: 'commit_or_rollback',
        label: 'Commit / Auto-Rollback',
        detail: `Bootloader triggered automatic rollback in ${rollbackLatencyMs} ms back to verified Slot ${activePartitionBefore} (${activeVersionBefore}).`,
        status: 'passed',
        durationMs: rollbackLatencyMs,
      },
    ];

    const updatedNodes = state.nodes.map((n) => {
      if (n.id !== node.id) return n;
      return {
        ...n,
        // Standby slot retains the staged image record while active slot stays on known-good backup
        slotAVersion: standbySlot === 'A' ? release.version : n.slotAVersion,
        slotBVersion: standbySlot === 'B' ? release.version : n.slotBVersion,
        slotAHash: standbySlot === 'A' ? computedSha256 : n.slotAHash,
        slotBHash: standbySlot === 'B' ? computedSha256 : n.slotBHash,
        activeSlot: activePartitionBefore,
        healthStatus: 'rolled_back' as const,
        lastSeen: 'just now',
        lastRollbackMs: rollbackLatencyMs,
      };
    });

    const rolloutAttempts = state.kpis.rolloutAttempts + 1;
    const automaticRollbacks = state.kpis.automaticRollbacks + 1;

    const result: OtaSimulationResult = {
      outcome: 'ROLLED_BACK',
      nodeId: node.id,
      firmwareId: release.id,
      firmwareVersion: release.version,
      steps,
      computedSha256,
      expectedSha256,
      signatureValid: true,
      partitionWritten: standbySlot,
      activePartitionBefore,
      activePartitionAfter: activePartitionBefore,
      activeVersionBefore,
      activeVersionAfter: activeVersionBefore,
      rollbackLatencyMs,
      reason: `Signed image ${release.version} failed post-boot health check on Slot ${standbySlot}; bootloader automatically rolled back to Slot ${activePartitionBefore} (${activeVersionBefore}) in ${rollbackLatencyMs} ms.`,
      timestamp,
    };

    const evt: AuditEvent = {
      id: makeEventId(state.nextEventSequence),
      timestamp,
      nodeId: node.id,
      category: 'rollback',
      severity: 'warning',
      title: `Automatic rollback executed (${rollbackLatencyMs} ms)`,
      detail: `${release.version} passed signature verification on Slot ${standbySlot} but failed post-boot health check. Restored Slot ${activePartitionBefore} (${activeVersionBefore}).`,
      digestPreview: computedSha256.slice(0, 16),
    };

    return {
      ...state,
      nodes: updatedNodes,
      auditLog: [evt, ...state.auditLog],
      kpis: {
        ...state.kpis,
        rolloutAttempts,
        updateSuccessRate: computeSuccessRate(state.kpis.signedUpdatesApplied, rolloutAttempts),
        automaticRollbacks,
        lastRollbackMs: rollbackLatencyMs,
      },
      lastRun: result,
      nextEventSequence: state.nextEventSequence + 1,
    };
  }

  // Step 5: Healthy post-boot check -> commit active partition swap to standbySlot
  const steps: PipelineStep[] = [
    {
      key: 'mtls_cert',
      label: 'mTLS & Local CA Check',
      detail: `Verified X.509 certificate ${node.certId} against Local Root CA.`,
      status: 'passed',
      durationMs: 11,
    },
    {
      key: 'sha256_sig',
      label: 'SHA-256 & Signature Verify',
      detail: `SHA-256 (${computedSha256.slice(0, 12)}...) & HMAC release signature verified.`,
      status: 'passed',
      durationMs: 15,
    },
    abStageStep,
    {
      key: 'reboot_health',
      label: 'Reboot & Health Probe',
      detail: `Booted Slot ${standbySlot} (${release.version}) — post-boot sensor telemetry & watchdog checks PASSED.`,
      status: 'passed',
      durationMs: 48,
    },
    {
      key: 'commit_or_rollback',
      label: 'Commit / Auto-Rollback',
      detail: `Atomic partition pointer swapped: Slot ${activePartitionBefore} -> Slot ${standbySlot} (${release.version}).`,
      status: 'passed',
      durationMs: 6,
    },
  ];

  const updatedNodes = state.nodes.map((n) => {
    if (n.id !== node.id) return n;
    return {
      ...n,
      activeSlot: standbySlot,
      slotAVersion: standbySlot === 'A' ? release.version : n.slotAVersion,
      slotBVersion: standbySlot === 'B' ? release.version : n.slotBVersion,
      slotAHash: standbySlot === 'A' ? computedSha256 : n.slotAHash,
      slotBHash: standbySlot === 'B' ? computedSha256 : n.slotBHash,
      healthStatus: 'healthy' as const,
      lastSeen: 'just now',
    };
  });

  const signedUpdatesApplied = state.kpis.signedUpdatesApplied + 1;
  const rolloutAttempts = state.kpis.rolloutAttempts + 1;

  const result: OtaSimulationResult = {
    outcome: 'UPDATED',
    nodeId: node.id,
    firmwareId: release.id,
    firmwareVersion: release.version,
    steps,
    computedSha256,
    expectedSha256,
    signatureValid: true,
    partitionWritten: standbySlot,
    activePartitionBefore,
    activePartitionAfter: standbySlot,
    activeVersionBefore,
    activeVersionAfter: release.version,
    reason: `Signed firmware ${release.version} verified, staged to Slot ${standbySlot}, and committed after passing post-boot health checks.`,
    timestamp,
  };

  const evt: AuditEvent = {
    id: makeEventId(state.nextEventSequence),
    timestamp,
    nodeId: node.id,
    category: 'verification',
    severity: 'success',
    title: `Signed update ${release.version} applied to Slot ${standbySlot}`,
    detail: `SHA-256 & HMAC verified. Swapped active partition from Slot ${activePartitionBefore} (${activeVersionBefore}) to Slot ${standbySlot} (${release.version}).`,
    digestPreview: computedSha256.slice(0, 16),
  };

  return {
    ...state,
    nodes: updatedNodes,
    auditLog: [evt, ...state.auditLog],
    kpis: {
      ...state.kpis,
      signedUpdatesApplied,
      rolloutAttempts,
      updateSuccessRate: computeSuccessRate(signedUpdatesApplied, rolloutAttempts),
    },
    lastRun: result,
    nextEventSequence: state.nextEventSequence + 1,
  };
}

export function clearAuditLog(state: SimulatorState): SimulatorState {
  return {
    ...state,
    auditLog: [],
  };
}

export function filterAuditEvents(
  events: AuditEvent[],
  category: 'all' | AuditEvent['category'],
  searchQuery: string
): AuditEvent[] {
  const q = searchQuery.trim().toLowerCase();
  return events.filter((evt) => {
    if (category !== 'all' && evt.category !== category) return false;
    if (!q) return true;
    return (
      evt.nodeId.toLowerCase().includes(q) ||
      evt.title.toLowerCase().includes(q) ||
      evt.detail.toLowerCase().includes(q) ||
      (evt.digestPreview?.toLowerCase().includes(q) ?? false)
    );
  });
}
