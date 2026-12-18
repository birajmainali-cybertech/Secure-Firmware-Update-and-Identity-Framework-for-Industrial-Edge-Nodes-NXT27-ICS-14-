import React from 'react';
import { CheckCircle2, RotateCcw, ShieldAlert, ShieldCheck, Timer } from 'lucide-react';
import type { KpiMetrics } from '../simulation/types';

interface KpiMetricsBarProps {
  kpis: KpiMetrics;
}

export const KpiMetricsBar: React.FC<KpiMetricsBarProps> = ({ kpis }) => {
  const cards = [
    {
      label: 'Update Success Rate',
      value: `${kpis.updateSuccessRate.toFixed(1)}%`,
      subtext: `${kpis.signedUpdatesApplied} of ${kpis.rolloutAttempts} rollouts committed`,
      icon: CheckCircle2,
      tone: kpis.updateSuccessRate >= 80 ? 'text-emerald-400' : 'text-amber-400',
      testId: 'kpi-success-rate',
    },
    {
      label: 'Signed Updates Applied',
      value: String(kpis.signedUpdatesApplied),
      subtext: 'SHA-256 + HMAC verified releases',
      icon: ShieldCheck,
      tone: 'text-sky-400',
      testId: 'kpi-signed-applied',
    },
    {
      label: 'Tampered Images Rejected',
      value: String(kpis.tamperedRejected),
      subtext:
        kpis.tamperedAttempted > 0
          ? `${kpis.tamperRejectionRate.toFixed(0)}% of ${kpis.tamperedAttempted} MitM attempts blocked`
          : '100% pre-flash rejection target',
      icon: ShieldAlert,
      tone: kpis.tamperedRejected > 0 ? 'text-rose-400' : 'text-slate-400',
      testId: 'kpi-tampered-rejected',
    },
    {
      label: 'Automatic Rollbacks',
      value: String(kpis.automaticRollbacks),
      subtext: 'Post-boot health fail recoveries',
      icon: RotateCcw,
      tone: kpis.automaticRollbacks > 0 ? 'text-amber-400' : 'text-slate-400',
      testId: 'kpi-rollbacks',
    },
    {
      label: 'Last Rollback Time',
      value: kpis.lastRollbackMs !== null ? `${kpis.lastRollbackMs} ms` : '—',
      subtext:
        kpis.lastRollbackMs !== null
          ? 'Dual-slot failover latency'
          : 'Awaiting rollback test',
      icon: Timer,
      tone: kpis.lastRollbackMs !== null ? 'text-amber-400' : 'text-slate-400',
      testId: 'kpi-rollback-ms',
    },
  ];

  return (
    <section aria-label="Key Performance Indicators" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            data-testid={card.testId}
            className="rounded-lg border border-slate-800/90 bg-[#111A27] p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">{card.label}</span>
              <Icon className={`h-4 w-4 shrink-0 ${card.tone}`} aria-hidden="true" />
            </div>
            <div className="font-mono text-2xl font-semibold tracking-tight text-slate-50 tabular-nums">
              {card.value}
            </div>
            <p className="text-xs text-slate-400 leading-snug">{card.subtext}</p>
          </div>
        );
      })}
    </section>
  );
};
