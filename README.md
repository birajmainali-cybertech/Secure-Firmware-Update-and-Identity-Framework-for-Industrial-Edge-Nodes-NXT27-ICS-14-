# Secure Firmware Update and Identity Framework for Industrial Edge Nodes

**Challenge:** PS 14 / NXT27-ICS-14 — Industrial Cybersecurity (ICS)  
**Lead Developer:** Biraj Mainali  

---

## Overview

Industrial sensor nodes, PLCs, and edge controllers often rely on shared credentials, unsigned firmware updates, or manual USB workflows. This prototype demonstrates a deterministic, cryptographically verifiable Over-the-Air (OTA) firmware update and device identity framework built around:

1. **Device Identity & Local CA Manager** — Provisions industrial edge nodes (`EDGE-NODE-01`, `EDGE-NODE-02`, `EDGE-NODE-03`, and on-demand nodes) with unique X.509 certificate IDs and SHA-256 fingerprints issued by a simulated Local Certificate Authority, with instant **Revoke / Reinstate** CRL enforcement.
2. **Signed Firmware Release & Verification Pipeline** — Computes real SHA-256 digests and HMAC-SHA256 release signatures (`crypto.ts` / `otaEngine.ts`) using constant-time digest comparison before touching flash memory:
   - **Valid Releases (`v2.1.0`, `v2.2.0`):** Verified, staged to the standby A/B partition, validated by post-boot health probes, and atomically committed.
   - **Tampered Image (`v2.2.0-tampered` or live 1-byte MitM payload modification):** 100% rejected prior to flash write while preserving the active partition.
   - **Faulty Signed Image (`v2.2.1-faulty`):** Passes signature verification, stages to the secondary partition, fails post-boot health checks, and triggers **automatic rollback** to the previous known-good partition while recording rollback latency (`ms`).
3. **KPI Metrics & Security Audit Log** — Tracks Update Success Rate, Signed Updates Applied, Tampered Images Rejected, Automatic Rollbacks, and Last Rollback Time alongside a filterable timestamped audit trail.
4. **Architecture & Threat Model Reference** — Documents the 6-step workflow, MitM/Spoofing/Faulty-Update mitigation matrix, `server.py` / `device.py` separation logic, and prototype scope boundaries.

## Local Development & Verification

```bash
npm install
npm run dev
```

Run the TypeScript build check and cryptographic/OTA unit tests:

```bash
npm run lint
npm run build
npx tsx --test src/simulation/otaEngine.test.ts
```

## Prototype Scope Note

Cryptographic verification, Local CA revocation, and dual-partition A/B rollback are simulated in software for hackathon evaluation against the tested threat model and do not represent certified hardware TPM/HSM guarantees.
