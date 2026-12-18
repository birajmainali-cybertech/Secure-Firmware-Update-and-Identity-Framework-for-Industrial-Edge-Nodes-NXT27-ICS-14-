import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { ArchitectureView } from './components/ArchitectureView';
import { AuditLogSection } from './components/AuditLogSection';
import { CaManagerSection } from './components/CaManagerSection';
import { KpiMetricsBar } from './components/KpiMetricsBar';
import { OtaPipelineSection } from './components/OtaPipelineSection';
import { TopBar, type AppView } from './components/TopBar';
import {
  clearAuditLog,
  createInitialState,
  executeFirmwareUpdate,
  provisionEdgeNode,
  toggleNodeCertificateStatus,
  type ProvisionNodeInput,
} from './simulation/otaEngine';
import type { SimulatorState } from './simulation/types';

export default function App() {
  const [simState, setSimState] = useState<SimulatorState>(() => createInitialState());
  const [activeView, setActiveView] = useState<AppView>('console');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('EDGE-NODE-01');
  const [selectedFirmwareId, setSelectedFirmwareId] = useState<string>('fw-v2.2.0');
  const [injectLiveTamper, setInjectLiveTamper] = useState<boolean>(false);

  const handleNavigate = (view: AppView, sectionId?: string) => {
    setActiveView(view);
    if (view === 'console' && sectionId) {
      setTimeout(() => {
        if (sectionId === 'top') {
          window.scrollTo({ top: 0, behavior: 'auto' });
        } else {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 20);
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleResetDemo = () => {
    const fresh = createInitialState();
    setSimState(fresh);
    setSelectedNodeId(fresh.nodes[0].id);
    setSelectedFirmwareId('fw-v2.2.0');
    setInjectLiveTamper(false);
  };

  const handleProvisionNode = (input: ProvisionNodeInput) => {
    setSimState((prev) => {
      const next = provisionEdgeNode(prev, input);
      const added = next.nodes[next.nodes.length - 1];
      if (added) {
        setSelectedNodeId(added.id);
      }
      return next;
    });
  };

  const handleToggleCertStatus = (nodeId: string) => {
    setSimState((prev) => toggleNodeCertificateStatus(prev, nodeId));
  };

  const handleDeployFirmware = () => {
    setSimState((prev) =>
      executeFirmwareUpdate(prev, selectedNodeId, selectedFirmwareId, {
        injectByteTamper: injectLiveTamper,
        tamperOffset: 20,
        simulatedRollbackMs: 142,
      })
    );
  };

  const handleRunPresetTestCase = (testCase: 1 | 2 | 3) => {
    const targetFirmware =
      testCase === 1
        ? 'fw-v2.2.0'
        : testCase === 2
        ? 'fw-v2.2.0-tampered'
        : 'fw-v2.2.1-faulty';

    setSelectedFirmwareId(targetFirmware);
    setInjectLiveTamper(false);

    setSimState((prev) => {
      // Ensure preset test runs against an active target if current node is revoked, or run on selectedNodeId
      const targetId = prev.nodes.some((n) => n.id === selectedNodeId)
        ? selectedNodeId
        : prev.nodes[0].id;
      return executeFirmwareUpdate(prev, targetId, targetFirmware, {
        injectByteTamper: false,
        simulatedRollbackMs: testCase === 3 ? 138 : undefined,
      });
    });
  };

  const handleClearLog = () => {
    setSimState((prev) => clearAuditLog(prev));
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#0B111B] text-slate-100">
      <TopBar
        activeView={activeView}
        onNavigate={handleNavigate}
        onResetDemo={handleResetDemo}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-6">
        {activeView === 'architecture' ? (
          <ArchitectureView onBackToConsole={() => handleNavigate('console', 'top')} />
        ) : (
          <div className="space-y-6">
            {/* Console Title & Context Header (unboxed metadata, zero-pill discipline) */}
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-400">
                  Challenge PS 14 <span aria-hidden="true">·</span> NXT27-ICS-14 <span aria-hidden="true">·</span> Industrial Cybersecurity (ICS) <span aria-hidden="true">·</span> Lead Developer: Biraj Mainali
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 text-balance">
                  Secure Firmware Update &amp; Identity Framework
                </h1>
              </div>

              <button
                type="button"
                onClick={() => handleNavigate('architecture')}
                className="inline-flex items-center gap-2 self-start md:self-auto px-3.5 py-2 text-xs font-medium rounded-md border border-slate-700 bg-[#111A27] hover:bg-slate-800 text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <BookOpen className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                Architecture &amp; Threat Model
              </button>
            </div>

            {/* 5-Metric Hackathon KPI Bar */}
            <KpiMetricsBar kpis={simState.kpis} />

            {/* Device Identity & Local CA Manager */}
            <CaManagerSection
              nodes={simState.nodes}
              selectedNodeId={selectedNodeId}
              onSelectNode={setSelectedNodeId}
              onProvisionNode={handleProvisionNode}
              onToggleCertStatus={handleToggleCertStatus}
            />

            {/* Signed Firmware Release & Verification Pipeline */}
            <OtaPipelineSection
              nodes={simState.nodes}
              releases={simState.releases}
              selectedNodeId={selectedNodeId}
              selectedFirmwareId={selectedFirmwareId}
              injectLiveTamper={injectLiveTamper}
              lastRun={simState.lastRun}
              onSelectNode={setSelectedNodeId}
              onSelectFirmware={(id) => {
                setSelectedFirmwareId(id);
                if (id === 'fw-v2.2.0-tampered') {
                  setInjectLiveTamper(false);
                }
              }}
              onToggleLiveTamper={setInjectLiveTamper}
              onDeploy={handleDeployFirmware}
              onRunPresetTestCase={handleRunPresetTestCase}
            />

            {/* Security Audit & OTA Event Log */}
            <AuditLogSection
              events={simState.auditLog}
              onClearLog={handleClearLog}
              onResetDemo={handleResetDemo}
            />
          </div>
        )}
      </main>

      <footer className="border-t border-slate-800/80 bg-[#0B111B]">
        <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row items-start sm:items-center justify-between gap-2 px-6 py-4 text-xs text-slate-400">
          <span>
            NXT27-ICS-14 Prototype · Secure Firmware Update and Identity Framework for Industrial Edge Nodes · Biraj Mainali
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => handleNavigate('architecture')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              Threat Model &amp; Scope Boundaries
            </button>
            <a
              href="/assets/aistudio/Secure_Firmware_Update_and_Identity_Framework_-_NXT27-ICS-14_1f56f7ed.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-200 transition-colors"
            >
              Technical Proposal (PDF)
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
