import React from 'react';

export type AppView = 'console' | 'architecture';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
  onResetDemo: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onNavigate,
  onResetDemo,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0B111B]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-3.5">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('console', 'top');
          }}
          className="font-display text-lg font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded"
        >
          NXT27-ICS-14
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          <button
            type="button"
            onClick={() => onNavigate('console', 'top')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-t ${
              activeView === 'console'
                ? 'border-sky-400 text-slate-100'
                : 'border-transparent text-slate-400 hover:text-slate-100'
            }`}
          >
            Operations Console
          </button>
          <button
            type="button"
            onClick={() => onNavigate('console', 'ca-manager')}
            className="whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 border-transparent text-slate-400 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-t"
          >
            Identity &amp; CA
          </button>
          <button
            type="button"
            onClick={() => onNavigate('console', 'ota-pipeline')}
            className="whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 border-transparent text-slate-400 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-t"
          >
            OTA Pipeline
          </button>
          <button
            type="button"
            onClick={() => onNavigate('architecture')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-t ${
              activeView === 'architecture'
                ? 'border-sky-400 text-slate-100'
                : 'border-transparent text-slate-400 hover:text-slate-100'
            }`}
          >
            Threat Model
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onResetDemo}
            className="px-4 py-2 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            Reset Demo
          </button>
        </div>
      </div>

      {/* Mobile secondary nav row kept compact */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center gap-4 overflow-x-auto border-t border-slate-800/80 px-6 py-2 text-xs font-medium"
      >
        <button
          type="button"
          onClick={() => onNavigate('console', 'top')}
          className={`whitespace-nowrap shrink-0 py-1 ${
            activeView === 'console' ? 'text-sky-400' : 'text-slate-400'
          }`}
        >
          Console
        </button>
        <button
          type="button"
          onClick={() => onNavigate('console', 'ca-manager')}
          className="whitespace-nowrap shrink-0 py-1 text-slate-400"
        >
          Identity &amp; CA
        </button>
        <button
          type="button"
          onClick={() => onNavigate('console', 'ota-pipeline')}
          className="whitespace-nowrap shrink-0 py-1 text-slate-400"
        >
          OTA Pipeline
        </button>
        <button
          type="button"
          onClick={() => onNavigate('architecture')}
          className={`whitespace-nowrap shrink-0 py-1 ${
            activeView === 'architecture' ? 'text-sky-400' : 'text-slate-400'
          }`}
        >
          Threat Model
        </button>
      </nav>
    </header>
  );
};
