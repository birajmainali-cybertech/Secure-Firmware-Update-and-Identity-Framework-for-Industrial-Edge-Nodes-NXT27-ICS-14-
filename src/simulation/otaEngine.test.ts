import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import { constantTimeEqual, hmacSha256Hex, injectSingleByteTamper, sha256Hex } from './crypto';
import {
  createInitialState,
  executeFirmwareUpdate,
  filterAuditEvents,
  provisionEdgeNode,
  toggleNodeCertificateStatus,
} from './otaEngine';

test('pure-TS SHA-256 and HMAC-SHA256 match Node crypto vectors', () => {
  const sample = 'NXT27-ICS-14::EDGE-NODE-01::Firmware-Payload';
  const expectedHash = createHash('sha256').update(sample).digest('hex');
  assert.equal(sha256Hex(sample), expectedHash);

  const secret = 'test-release-key';
  const expectedHmac = createHmac('sha256', secret).update(sample).digest('hex');
  assert.equal(hmacSha256Hex(secret, sample), expectedHmac);

  assert.equal(constantTimeEqual(expectedHash, expectedHash), true);
  assert.equal(constantTimeEqual(expectedHash, expectedHash.slice(0, -1) + '0'), false);
});

test('Test Case 1: Legitimate signed firmware v2.2.0 swaps A/B partition and updates KPIs', () => {
  const initial = createInitialState();
  const nodeBefore = initial.nodes.find((n) => n.id === 'EDGE-NODE-01')!;
  assert.equal(nodeBefore.activeSlot, 'A');
  assert.equal(nodeBefore.slotAVersion, 'v2.1.0');

  const next = executeFirmwareUpdate(initial, 'EDGE-NODE-01', 'fw-v2.2.0');
  assert.equal(next.lastRun?.outcome, 'UPDATED');
  assert.equal(next.lastRun?.partitionWritten, 'B');
  assert.equal(next.lastRun?.activePartitionAfter, 'B');
  assert.equal(next.lastRun?.activeVersionAfter, 'v2.2.0');

  const nodeAfter = next.nodes.find((n) => n.id === 'EDGE-NODE-01')!;
  assert.equal(nodeAfter.activeSlot, 'B');
  assert.equal(nodeAfter.slotBVersion, 'v2.2.0');
  assert.equal(nodeAfter.slotAVersion, 'v2.1.0'); // Backup slot preserved
  assert.equal(next.kpis.signedUpdatesApplied, initial.kpis.signedUpdatesApplied + 1);
  assert.equal(next.kpis.updateSuccessRate, 100);
});

test('Test Case 2: Tampered firmware is 100% rejected before touching flash partitions', () => {
  const initial = createInitialState();
  const next = executeFirmwareUpdate(initial, 'EDGE-NODE-02', 'fw-v2.2.0-tampered');

  assert.equal(next.lastRun?.outcome, 'REJECTED_TAMPERED');
  assert.equal(next.lastRun?.signatureValid, false);
  assert.equal(next.lastRun?.partitionWritten, null);
  assert.equal(next.lastRun?.activePartitionAfter, 'A');

  const nodeAfter = next.nodes.find((n) => n.id === 'EDGE-NODE-02')!;
  assert.equal(nodeAfter.activeSlot, 'A');
  assert.equal(nodeAfter.slotAVersion, 'v2.1.0');
  assert.equal(nodeAfter.slotBVersion, 'v2.0.4');
  assert.equal(next.kpis.tamperedAttempted, 1);
  assert.equal(next.kpis.tamperedRejected, 1);
  assert.equal(next.kpis.tamperRejectionRate, 100);

  // Also test live 1-byte tamper injection on an otherwise valid firmware release
  const injected = injectSingleByteTamper('HELLO_FIRMWARE_IMAGE_BYTES', 5);
  assert.notEqual(injected.tamperedBody, 'HELLO_FIRMWARE_IMAGE_BYTES');

  const liveTamperState = executeFirmwareUpdate(next, 'EDGE-NODE-01', 'fw-v2.2.0', {
    injectByteTamper: true,
    tamperOffset: 10,
  });
  assert.equal(liveTamperState.lastRun?.outcome, 'REJECTED_TAMPERED');
  assert.equal(liveTamperState.kpis.tamperedRejected, 2);
  assert.equal(liveTamperState.kpis.tamperRejectionRate, 100);
});

test('Test Case 3: Faulty signed firmware triggers automatic A/B rollback and records latency', () => {
  const initial = createInitialState();
  const next = executeFirmwareUpdate(initial, 'EDGE-NODE-03', 'fw-v2.2.1-faulty', {
    simulatedRollbackMs: 138,
  });

  assert.equal(next.lastRun?.outcome, 'ROLLED_BACK');
  assert.equal(next.lastRun?.signatureValid, true);
  assert.equal(next.lastRun?.partitionWritten, 'A'); // Standby slot for node 03 (whose active is B)
  assert.equal(next.lastRun?.activePartitionAfter, 'B');
  assert.equal(next.lastRun?.activeVersionAfter, 'v2.1.0');
  assert.equal(next.lastRun?.rollbackLatencyMs, 138);

  const nodeAfter = next.nodes.find((n) => n.id === 'EDGE-NODE-03')!;
  assert.equal(nodeAfter.activeSlot, 'B');
  assert.equal(nodeAfter.healthStatus, 'rolled_back');
  assert.equal(nodeAfter.lastRollbackMs, 138);
  assert.equal(next.kpis.automaticRollbacks, 1);
  assert.equal(next.kpis.lastRollbackMs, 138);
  assert.equal(next.kpis.updateSuccessRate, 75);
});

test('Local CA provisioning, certificate revocation blocks OTA, and reinstatement restores OTA', () => {
  const initial = createInitialState();
  const provisioned = provisionEdgeNode(initial, {
    name: 'Turbine Vibration Monitor',
    deviceType: 'Sensor',
    zone: 'Turbine Hall · Bay 2',
  });

  assert.equal(provisioned.nodes.length, 4);
  const newNode = provisioned.nodes[3];
  assert.equal(newNode.id, 'EDGE-NODE-04');
  assert.match(newNode.certId, /^X509-ICS-/);
  assert.equal(newNode.certStatus, 'active');

  const revoked = toggleNodeCertificateStatus(provisioned, 'EDGE-NODE-04');
  assert.equal(revoked.nodes[3].certStatus, 'revoked');

  const blockedOta = executeFirmwareUpdate(revoked, 'EDGE-NODE-04', 'fw-v2.2.0');
  assert.equal(blockedOta.lastRun?.outcome, 'REJECTED_REVOKED');
  assert.equal(blockedOta.nodes[3].slotAVersion, 'v2.1.0');

  const reinstated = toggleNodeCertificateStatus(blockedOta, 'EDGE-NODE-04');
  assert.equal(reinstated.nodes[3].certStatus, 'active');

  const allowedOta = executeFirmwareUpdate(reinstated, 'EDGE-NODE-04', 'fw-v2.2.0');
  assert.equal(allowedOta.lastRun?.outcome, 'UPDATED');
  assert.equal(allowedOta.nodes[3].slotBVersion, 'v2.2.0');
});

test('Audit event filtering supports category and search query', () => {
  const s1 = createInitialState();
  const s2 = executeFirmwareUpdate(s1, 'EDGE-NODE-01', 'fw-v2.2.0-tampered');
  const s3 = executeFirmwareUpdate(s2, 'EDGE-NODE-02', 'fw-v2.2.1-faulty');

  assert.equal(filterAuditEvents(s3.auditLog, 'alert', '').length, 1);
  assert.equal(filterAuditEvents(s3.auditLog, 'rollback', '').length, 1);
  assert.equal(filterAuditEvents(s3.auditLog, 'all', 'EDGE-NODE-02').length, 2);
});
