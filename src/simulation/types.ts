export type PartitionSlot = 'A' | 'B';
export type NodeCertStatus = 'active' | 'revoked';
export type NodeHealthStatus = 'healthy' | 'updating' | 'rolled_back' | 'revoked';

export interface EdgeNode {
  id: string;
  name: string;
  deviceType: 'Sensor' | 'PLC' | 'Telemetry' | 'Actuator';
  zone: string;
  ipAddress: string;
  certId: string;
  certFingerprint: string;
  certIssuer: string;
  certIssuedAt: string;
  certStatus: NodeCertStatus;
  revokedAt?: string;
  activeSlot: PartitionSlot;
  slotAVersion: string;
  slotBVersion: string;
  slotAHash: string;
  slotBHash: string;
  healthStatus: NodeHealthStatus;
  uptimeSeconds: number;
  lastSeen: string;
  lastRollbackMs?: number;
}

export type FirmwareReleaseType = 'valid' | 'tampered' | 'faulty';

export interface FirmwareRelease {
  id: string;
  version: string;
  title: string;
  releaseType: FirmwareReleaseType;
  payloadBody: string;
  expectedSha256: string;
  actualSha256: string;
  hmacSignature: string;
  sizeKb: number;
  healthCheckPass: boolean;
  releasedAt: string;
  notes: string;
  tamperedByteOffset?: number;
}

export type PipelineStepKey =
  | 'mtls_cert'
  | 'sha256_sig'
  | 'ab_stage'
  | 'reboot_health'
  | 'commit_or_rollback';

export type PipelineStepStatus = 'pending' | 'running' | 'passed' | 'failed' | 'skipped';

export interface PipelineStep {
  key: PipelineStepKey;
  label: string;
  detail: string;
  status: PipelineStepStatus;
  durationMs: number;
}

export type OtaOutcome =
  | 'UPDATED'
  | 'REJECTED_TAMPERED'
  | 'REJECTED_REVOKED'
  | 'ROLLED_BACK';

export interface OtaSimulationResult {
  outcome: OtaOutcome;
  nodeId: string;
  firmwareId: string;
  firmwareVersion: string;
  steps: PipelineStep[];
  computedSha256: string;
  expectedSha256: string;
  signatureValid: boolean;
  partitionWritten: PartitionSlot | null;
  activePartitionBefore: PartitionSlot;
  activePartitionAfter: PartitionSlot;
  activeVersionBefore: string;
  activeVersionAfter: string;
  rollbackLatencyMs?: number;
  reason: string;
  timestamp: string;
}

export type AuditCategory = 'identity' | 'verification' | 'alert' | 'rollback';
export type AuditSeverity = 'info' | 'success' | 'warning' | 'critical';

export interface AuditEvent {
  id: string;
  timestamp: string;
  nodeId: string;
  category: AuditCategory;
  severity: AuditSeverity;
  title: string;
  detail: string;
  digestPreview?: string;
}

export interface KpiMetrics {
  signedUpdatesApplied: number;
  rolloutAttempts: number;
  updateSuccessRate: number;
  tamperedAttempted: number;
  tamperedRejected: number;
  tamperRejectionRate: number;
  automaticRollbacks: number;
  lastRollbackMs: number | null;
}

export interface SimulatorState {
  nodes: EdgeNode[];
  releases: FirmwareRelease[];
  auditLog: AuditEvent[];
  kpis: KpiMetrics;
  lastRun: OtaSimulationResult | null;
  nextNodeSequence: number;
  nextEventSequence: number;
}
