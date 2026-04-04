import React, { useState } from 'react';
import { Search, ShieldAlert, ShieldCheck, Activity, DatabaseZap, BrainCircuit, Cpu, Globe } from 'lucide-react';

/* ─── Risk Score Gauge ─── */
function RiskGauge({ score }) {
  const color = score >= 75 ? '#ef4444' : score >= 40 ? '#f59e0b' : '#22c55e';
  const label = score >= 75 ? 'High Risk' : score >= 40 ? 'Medium Risk' : 'Low Risk';
  const bgClass = score >= 75 ? 'bg-red-500/10' : score >= 40 ? 'bg-amber-500/10' : 'bg-emerald-500/10';
  const borderClass = score >= 75 ? 'border-red-500/20' : score >= 40 ? 'border-amber-500/20' : 'border-emerald-500/20';
  const textClass = score >= 75 ? 'text-red-400' : score >= 40 ? 'text-amber-400' : 'text-emerald-400';

  return (
    <div className={`flex items-center justify-between rounded-xl ${bgClass} border ${borderClass} px-4 py-3`}>
      <div>
        <p className="text-[10px] uppercase tracking-widest font-semibold text-white/30 mb-0.5">AI Risk Score</p>
        <p className={`text-2xl font-semibold font-mono tracking-tight ${textClass}`}>{score}<span className="text-sm text-white/25 ml-0.5">%</span></p>
      </div>
      <div className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${borderClass} ${bgClass} ${textClass}`}>{label}</div>
    </div>
  );
}

/* ─── Feature Chip ─── */
function FeatureChip({ label, value, highlight }) {
  return (
    <div className={`flex items-center justify-between rounded-lg border px-3 py-2 gap-3 text-left ${
      highlight ? 'bg-red-500/8 border-red-500/20' : 'bg-white/[0.03] border-white/[0.06]'
    }`}>
      <span className="text-[10px] uppercase tracking-widest font-medium text-white/35 truncate flex-1">{label}</span>
      <span className={`text-[12px] font-semibold font-mono flex-shrink-0 ${highlight ? 'text-red-400' : 'text-white/70'}`}>{value}</span>
    </div>
  );
}

export default function UrlScanner() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleScan = async (e) => {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch('https://cerberus-v5b5.onrender.com/api/url/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setResult(await response.json());
    } catch (err) {
      console.error(err);
      setResult({
        url,
        final_verdict: false,
        user_message: 'Failed to reach intelligence API. Check network or API status.',
        database_check: { is_safe: false, note: 'Connection failed.' },
        ai_analysis: { risk_score: 100, risk_level: 'High', features_analyzed: { length: url.length } }
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">

      {/* ─── Panel Header ─── */}
      <div className="px-6 pt-6 pb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-500/20 flex items-center justify-center">
            <Globe size={13} className="text-indigo-400" />
          </div>
          <h2 className="text-[15px] font-semibold text-white tracking-tight">URL Threat Scanner</h2>
        </div>
        <p className="text-[12px] text-white/30 ml-10">VirusTotal + RandomForest ML · 16 lexical features</p>
      </div>

      {/* ─── Input ─── */}
      <div className="px-6 py-5 border-b border-white/[0.06]">
        <form onSubmit={handleScan} className="flex gap-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25 pointer-events-none" />
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={loading}
              spellCheck="false"
              placeholder="https://example.com/path"
              className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[13px] text-white placeholder-white/20 font-medium focus:outline-none focus:border-indigo-500/50 focus:bg-white/[0.06] transition-all"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !url.trim()}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-[13px] font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 flex-shrink-0"
          >
            {loading ? <Activity size={14} className="animate-spin" /> : <Search size={14} />}
            {loading ? 'Scanning' : 'Scan'}
          </button>
        </form>
      </div>

      {/* ─── Results ─── */}
      <div className="flex-grow overflow-y-auto px-6 py-5">
        {/* Idle state */}
        {!result && !loading && (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-center py-16">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center">
              <Globe size={20} className="text-white/15" />
            </div>
            <div>
              <p className="text-[13px] font-medium text-white/25">No URL analyzed yet</p>
              <p className="text-[12px] text-white/15 mt-1">Paste a URL above to run multi-layer analysis</p>
            </div>
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="space-y-4 fade-up">

            {/* Verdict banner */}
            <div className={`rounded-xl border p-4 flex items-start gap-4 ${
              result.final_verdict
                ? 'bg-emerald-500/[0.06] border-emerald-500/20'
                : 'bg-red-500/[0.06] border-red-500/20'
            }`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                result.final_verdict ? 'bg-emerald-500/15' : 'bg-red-500/15'
              }`}>
                {result.final_verdict
                  ? <ShieldCheck size={16} className="text-emerald-400" />
                  : <ShieldAlert size={16} className="text-red-400" />
                }
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className={`text-[13px] font-semibold ${result.final_verdict ? 'text-emerald-300' : 'text-red-300'}`}>
                    {result.final_verdict ? 'URL Appears Safe' : 'Threat Detected'}
                  </p>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    result.final_verdict
                      ? 'bg-emerald-500/15 border-emerald-500/25 text-emerald-400'
                      : 'bg-red-500/15 border-red-500/25 text-red-400'
                  }`}>
                    {result.final_verdict ? 'CLEAR' : 'BLOCKED'}
                  </span>
                </div>
                <p className="text-[12px] text-white/45 leading-relaxed">{result.user_message}</p>
              </div>
            </div>

            {/* AI Risk Score */}
            <RiskGauge score={result.ai_analysis.risk_score} />

            {/* Bento row: AI + DB */}
            <div className="grid grid-cols-2 gap-3">
              {/* AI Analysis */}
              <div className="rounded-xl bg-white/[0.02] border border-white/[0.06] p-4">
                <div className="flex items-center gap-2 mb-3">
                  <BrainCircuit size={13} className="text-indigo-400" />
                  <span className="text-[11px] font-semibold text-white/40 uppercase tracking-wider">Neural Layer</span>
                </div>
                <p className="text-[10px] text-white/25 mb-3 leading-relaxed">150 decision trees · Kaggle phishing dataset</p>
                {/* Progress bar */}
                <div className="relative overflow-hidden rounded-full bg-white/[0.06] h-1">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full transition-all duration-700"
                    style={{
                      width: `${result.ai_analysis.risk_score}%`,
                      background: result.ai_analysis.risk_score >= 75 ? '#ef4444' : result.ai_analysis.risk_score >= 40 ? '#f59e0b' : '#22c55e',
                      boxShadow: `0 0 8px ${result.ai_analysis.risk_score >= 75 ? '#ef444460' : result.ai_analysis.risk_score >= 40 ? '#f59e0b60' : '#22c55e60'}`
                    }}
                  />
                </div>
              </div>

              {/* DB check */}
              <div className="rounded-xl bg-white/[0.02] border border-white/[0.06] p-4">
                <div className="flex items-center gap-2 mb-3">
                  <DatabaseZap size={13} className="text-fuchsia-400" />
                  <span className="text-[11px] font-semibold text-white/40 uppercase tracking-wider">DB Ledger</span>
                </div>
                <div className="flex items-end gap-3">
                  <div>
                    <p className="text-[10px] text-white/25 mb-1">Malicious</p>
                    <p className={`text-2xl font-semibold font-mono ${result.database_check.is_safe ? 'text-emerald-400' : 'text-red-400'}`}>
                      {result.database_check.stats?.malicious ?? 0}
                    </p>
                  </div>
                  <div className="pb-0.5">
                    <p className={`text-[11px] font-medium ${result.database_check.is_safe ? 'text-white/30' : 'text-red-400/60'}`}>
                      / {result.database_check.stats
                          ? (result.database_check.stats.harmless + result.database_check.stats.malicious + result.database_check.stats.suspicious)
                          : 94} engines
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Feature breakdown */}
            {result.ai_analysis.features_analyzed && Object.keys(result.ai_analysis.features_analyzed).length > 0 && (
              <div className="rounded-xl bg-white/[0.02] border border-white/[0.06] p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Cpu size={13} className="text-white/30" />
                  <span className="text-[11px] font-semibold text-white/40 uppercase tracking-wider">Feature Breakdown</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {Object.entries(result.ai_analysis.features_analyzed).map(([key, val]) => (
                    <FeatureChip
                      key={key}
                      label={key === 'phish_hints' ? 'Phish Keywords' : key}
                      value={val}
                      highlight={key === 'phish_hints' && val > 0}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* DB note */}
            <div className="rounded-xl bg-white/[0.02] border border-white/[0.06] px-4 py-3">
              <p className="text-[11px] font-medium text-white/25 leading-relaxed">{result.database_check.note}</p>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
