import React, { useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';
import UrlScanner from './components/UrlScanner';
import PasswordEvaluator from './components/PasswordEvaluator';

function App() {
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  return (
    <div className="min-h-screen bg-[#0c0c0f] text-[#e8e8ed] font-sans flex flex-col">

      {/* ─── Top Navigation Bar ─── */}
      <nav className="h-16 border-b border-white/[0.06] bg-[#0c0c0f]/80 backdrop-blur-md flex items-center sticky top-0 z-50 px-6 sm:px-8">
        <div className="max-w-[1440px] w-full mx-auto flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
              <ShieldCheck size={16} strokeWidth={2} className="text-white" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[15px] font-semibold tracking-tight text-white">Cerberus</span>
              <span className="text-[11px] text-white/30 font-medium hidden sm:inline">Security Intelligence</span>
            </div>
          </div>

          {/* Status indicator */}
          <div className="flex items-center gap-2 text-[12px] text-white/40 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 status-dot" style={{color: 'rgba(52,211,153,0.4)'}}></span>
            <span className="hidden sm:inline">All Systems Operational</span>
          </div>
        </div>
      </nav>

      {/* ─── Page Header ─── */}
      <div className="max-w-[1440px] w-full mx-auto px-6 sm:px-8 pt-10 pb-6">
        <p className="text-[13px] font-medium text-indigo-400/80 tracking-wide uppercase mb-2">Security Analysis</p>
        <h1 className="text-[28px] sm:text-[32px] font-semibold text-white tracking-tight leading-none">
          Threat Detection Console
        </h1>
        <p className="mt-2 text-[14px] text-white/35 max-w-xl leading-relaxed">
          Multi-layer threat analysis using RandomForest ML inference and HaveIBeenPwned k-Anonymity verification.
        </p>
      </div>

      {/* ─── Two-column bento grid ─── */}
      <main className="flex-grow max-w-[1440px] w-full mx-auto px-6 sm:px-8 pb-12">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">

          {/* URL Scanner Panel */}
          <div className="rounded-2xl border border-white/[0.07] bg-[#111115] overflow-hidden flex flex-col">
            <UrlScanner />
          </div>

          {/* Password Panel */}
          <div className="rounded-2xl border border-white/[0.07] bg-[#111115] overflow-hidden flex flex-col">
            <PasswordEvaluator />
          </div>

        </div>
      </main>

      {/* ─── Footer ─── */}
      <footer className="max-w-[1440px] w-full mx-auto px-6 sm:px-8 pb-8 flex items-center justify-between">
        <p className="text-[11px] text-white/20 font-medium">
          Analysis performed locally. No data is stored or transmitted beyond verification APIs.
        </p>
        <p className="text-[11px] text-white/20 font-medium hidden sm:block">
          Cerberus v3.2.0
        </p>
      </footer>
    </div>
  );
}

export default App;
