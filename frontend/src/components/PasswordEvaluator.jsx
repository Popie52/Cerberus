import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, Activity, ShieldAlert, Key, Zap, CheckCircle, AlertTriangle, Hash, Lock } from 'lucide-react';
import zxcvbn from 'zxcvbn';

/* ─── Strength segments ─── */
const TIER_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e'];
const TIER_LABELS = ['Weak', 'Fair', 'Strong', 'Very Strong'];
const TIER_TEXT   = ['text-red-400', 'text-orange-400', 'text-yellow-400', 'text-emerald-400'];

function StrengthBar({ score, max }) {
  return (
    <div className="flex gap-1.5">
      {Array.from({ length: max }, (_, i) => (
        <div
          key={i}
          className="flex-1 h-1 rounded-full transition-all duration-500"
          style={{
            background: i < score ? TIER_COLORS[score - 1] : '#ffffff0f',
            boxShadow: i < score && score > 0 ? `0 0 6px ${TIER_COLORS[score - 1]}50` : 'none',
          }}
        />
      ))}
    </div>
  );
}

/* ─── Metric tile ─── */
function MetricTile({ label, value, sub, accent }) {
  return (
    <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3 flex flex-col gap-1">
      <p className="text-[10px] uppercase tracking-widest font-semibold text-white/25">{label}</p>
      <p className={`text-xl font-semibold font-mono leading-none tracking-tight ${accent || 'text-white/80'}`}>{value}</p>
      {sub && <p className="text-[10px] text-white/20 font-medium">{sub}</p>}
    </div>
  );
}

export default function PasswordEvaluator() {
  const [password, setPassword]       = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading]         = useState(false);
  const [result, setResult]           = useState(null);
  const [liveMetrics, setLiveMetrics] = useState({ entropy: 0, patterns: [], diversity: 0 });

  const hashSHA1 = async (pw) => {
    const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(pw));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  };

  const runBreachCheck = async (pwd, zResult) => {
    setLoading(true);
    try {
      /* ── custom heuristics ── */
      let score = zResult.score;
      const feedback = [];
      const div = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/].filter(r => r.test(pwd)).length;

      if (pwd.length < 8)                                          { score = Math.min(score, 1); feedback.push('Use at least 8 characters.'); }
      else if (pwd.length < 12)                                    { score = Math.min(score, 2); feedback.push('Use at least 12 characters for better security.'); }
      else if (pwd.length < 14 && score === 4)                    { score = 3;                  feedback.push('14+ characters recommended for enterprise-grade strength.'); }

      if (div < 3 && score > 2)                                   { score = Math.min(score, 2); feedback.push('Mix uppercase, lowercase, numbers, and symbols.'); }
      else if (div < 4 && score === 4)                            { score = 3;                  feedback.push('Use all 4 character types for maximum diversity.'); }

      if (/(.)\1{2,}/.test(pwd))                                  { score = Math.min(score, 2); feedback.push('Avoid sequential repeated characters (e.g. "aaa").'); }
      if (/(123|qwer|asdf|zxcv|password|admin)/i.test(pwd))      { score = Math.min(score, 1); feedback.push('Contains a commonly attacked pattern.'); }
      if (/^[a-zA-Z]+$/.test(pwd))                               { score = Math.min(score, 2); feedback.push('Letters only — add numbers or symbols.'); }
      if (/^([A-Z][a-z]+){2,}$/.test(pwd))                       { score = Math.min(score, 1); feedback.push('CamelCase is predictable — interleave symbols.'); }
      if (/^[a-zA-Z]+[!@#$%^&*_+]?[0-9]{1,4}$/.test(pwd))       { score = Math.min(score, 2); feedback.push('Appending numbers at the end is a known pattern.'); }

      if (zResult.feedback.warning) feedback.push(zResult.feedback.warning);
      feedback.push(...zResult.feedback.suggestions);
      const uniqueFeedback = [...new Set(feedback)];

      /* ── breach check ── */
      const hash    = await hashSHA1(pwd);
      const prefix  = hash.slice(0, 5);
      const suffix  = hash.slice(5);
      const res     = await fetch(`https://cerberus-v5b5.onrender.com/api/password/breach-check/${prefix}`);
      const data    = await res.json();

      let breached = false, breachCount = 0;
      for (const line of data.hashes) {
        const [s, c] = line.split(':');
        if (s === suffix) { breached = true; breachCount = parseInt(c, 10); break; }
      }

      const finalVerdict = !breached && score >= 3;
      setResult({
        final_verdict: finalVerdict,
        user_message: breached
          ? `Found in ${breachCount.toLocaleString()} data breaches. Change immediately.`
          : score < 3
            ? 'Password structure is weak. Apply the recommendations below.'
            : 'Password cleared — no active breach records found.',
        strength: { score, max: 4, guesses: zResult.guesses, feedback: uniqueFeedback },
        breach: { breached, count: breachCount },
      });

    } catch (err) {
      console.error(err);
      setResult({
        final_verdict: false,
        user_message: 'Verification API unavailable. Results based on local analysis only.',
        strength: { score: 1, max: 4, guesses: 0, feedback: ['API connection failed.'] },
        breach: { breached: false, count: 0 },
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!password) { setResult(null); setLiveMetrics({ entropy: 0, patterns: [], diversity: 0 }); return; }

    const zr      = zxcvbn(password);
    const div     = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/].filter(r => r.test(password)).length;
    const entropy = Math.round(Math.log2(zr.guesses || 1));
    const patterns = [...new Set(zr.sequence.map(s => s.pattern))];
    setLiveMetrics({ entropy, patterns, diversity: div });

    setLoading(true);
    const t = setTimeout(() => runBreachCheck(password, zr), 500);
    return () => clearTimeout(t);
  }, [password]);

  return (
    <div className="flex flex-col h-full">

      {/* ─── Panel Header ─── */}
      <div className="px-6 pt-6 pb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-7 h-7 rounded-lg bg-fuchsia-500/15 border border-fuchsia-500/20 flex items-center justify-center">
            <Key size={13} className="text-fuchsia-400" />
          </div>
          <h2 className="text-[15px] font-semibold text-white tracking-tight">Password Strength</h2>
        </div>
        <p className="text-[12px] text-white/30 ml-10">HIBP k-Anonymity · Custom heuristics · zxcvbn entropy</p>
      </div>

      {/* ─── Input ─── */}
      <div className="px-6 py-5 border-b border-white/[0.06]">
        <div className="relative group">
          <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25 pointer-events-none" />
          <input
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="off"
            spellCheck="false"
            placeholder="Enter password to evaluate…"
            className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[13px] text-white placeholder-white/20 font-medium tracking-wider focus:outline-none focus:border-fuchsia-500/50 focus:bg-white/[0.06] transition-all"
          />
          <button
            type="button"
            onClick={() => setShowPassword(s => !s)}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/25 hover:text-white/60 transition-colors"
          >
            {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        </div>

        {/* Live metrics bar — only while typing */}
        {password && (
          <div className="mt-4 space-y-3 fade-up">
            <StrengthBar score={result?.strength?.score ?? 0} max={4} />
            <div className="grid grid-cols-4 gap-2">
              <MetricTile label="Entropy" value={liveMetrics.entropy} sub="bits" />
              <MetricTile label="Diversity" value={`${liveMetrics.diversity}/4`} />
              <MetricTile
                label="Pattern"
                value={liveMetrics.patterns[0] ?? '—'}
                accent={liveMetrics.patterns.length ? 'text-amber-400/70' : 'text-emerald-400/70'}
              />
              <MetricTile
                label="Leaks"
                value={loading ? '…' : (result?.breach?.count?.toLocaleString() ?? '0')}
                accent={result?.breach?.breached ? 'text-red-400' : undefined}
              />
            </div>
          </div>
        )}
      </div>

      {/* ─── Results ─── */}
      <div className="flex-grow overflow-y-auto px-6 py-5">
        {/* Idle */}
        {!password && (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-center py-16">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center">
              <Key size={20} className="text-white/15" />
            </div>
            <div>
              <p className="text-[13px] font-medium text-white/25">No password entered</p>
              <p className="text-[12px] text-white/15 mt-1">Results update automatically as you type</p>
            </div>
          </div>
        )}

        {/* Analyzing */}
        {password && loading && !result && (
          <div className="flex items-center justify-center gap-2 py-12 text-white/25">
            <Activity size={14} className="animate-spin" />
            <span className="text-[12px] font-medium">Running verification…</span>
          </div>
        )}

        {/* Results */}
        {result && password && (
          <div className="space-y-4 fade-up">

            {/* Verdict */}
            <div className={`rounded-xl border p-4 flex items-start gap-4 ${
              result.breach.breached
                ? 'bg-red-500/[0.06] border-red-500/20'
                : result.final_verdict
                  ? 'bg-emerald-500/[0.06] border-emerald-500/20'
                  : 'bg-amber-500/[0.06] border-amber-500/20'
            }`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                result.breach.breached ? 'bg-red-500/15' : result.final_verdict ? 'bg-emerald-500/15' : 'bg-amber-500/15'
              }`}>
                {result.breach.breached
                  ? <ShieldAlert size={16} className="text-red-400" />
                  : result.final_verdict
                    ? <CheckCircle size={16} className="text-emerald-400" />
                    : <AlertTriangle size={16} className="text-amber-400" />
                }
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <p className={`text-[13px] font-semibold ${
                    result.breach.breached ? 'text-red-300' : result.final_verdict ? 'text-emerald-300' : 'text-amber-300'
                  }`}>
                    {result.breach.breached ? 'Compromised Password' : result.final_verdict ? 'Secure Password' : 'Needs Improvement'}
                  </p>
                  {result.strength.score > 0 && (
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                      result.strength.score <= 1 ? 'bg-red-500/10 border-red-500/20 text-red-400'
                      : result.strength.score === 2 ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                      : result.strength.score === 3 ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400'
                      : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                    }`}>
                      {TIER_LABELS[result.strength.score - 1]}
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-white/40 leading-relaxed">{result.user_message}</p>
              </div>
            </div>

            {/* Stats bento row */}
            <div className="grid grid-cols-2 gap-3">
              {/* Strength */}
              <div className="rounded-xl bg-white/[0.02] border border-white/[0.06] p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Zap size={13} className="text-yellow-400/60" />
                  <span className="text-[11px] font-semibold text-white/35 uppercase tracking-wider">Strength</span>
                </div>
                <p className={`text-3xl font-semibold font-mono mb-2 ${TIER_TEXT[result.strength.score - 1] || 'text-white/30'}`}>
                  {result.strength.score}<span className="text-base text-white/20 ml-0.5">/{result.strength.max}</span>
                </p>
                <StrengthBar score={result.strength.score} max={result.strength.max} />
              </div>

              {/* Breach */}
              <div className={`rounded-xl border p-4 ${result.breach.breached ? 'bg-red-500/[0.04] border-red-500/20' : 'bg-white/[0.02] border-white/[0.06]'}`}>
                <div className="flex items-center gap-2 mb-3">
                  <Hash size={13} className={result.breach.breached ? 'text-red-400' : 'text-white/25'} />
                  <span className="text-[11px] font-semibold text-white/35 uppercase tracking-wider">Breach DB</span>
                </div>
                <p className={`text-3xl font-semibold font-mono mb-1 ${result.breach.breached ? 'text-red-400' : 'text-emerald-400'}`}>
                  {result.breach.count.toLocaleString()}
                </p>
                <p className="text-[10px] text-white/25 font-medium">
                  {result.breach.breached ? 'exposures found' : 'no breach records'}
                </p>
              </div>
            </div>

            {/* Guesses */}
            <div className="rounded-xl bg-white/[0.02] border border-white/[0.06] px-4 py-3 flex items-center justify-between">
              <span className="text-[11px] font-medium text-white/30 uppercase tracking-wider">Estimated crack attempts</span>
              <span className="text-[13px] font-semibold font-mono text-white/60">
                {result.strength.guesses?.toLocaleString?.() ?? '—'}
              </span>
            </div>

            {/* Recommendations */}
            {result.strength.feedback?.length > 0 && (
              <div className="rounded-xl bg-white/[0.02] border border-white/[0.06] p-4">
                <p className="text-[11px] font-semibold text-white/30 uppercase tracking-wider mb-3">Recommendations</p>
                <ul className="space-y-2">
                  {result.strength.feedback.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-[12px] text-white/50 leading-relaxed">
                      <span className="w-1 h-1 rounded-full bg-white/20 flex-shrink-0 mt-1.5"></span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

          </div>
        )}
      </div>
    </div>
  );
}
