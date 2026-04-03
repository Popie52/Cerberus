import React, { useState } from 'react';
import { Shield, Eye, EyeOff, Activity, ShieldAlert, Key, Zap, CheckCircle, AlertTriangle, User, Calendar, Mail, ChevronDown, ChevronUp } from 'lucide-react';
import zxcvbn from 'zxcvbn';

export default function PasswordEvaluator() {
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [dob, setDob] = useState('');
  const [email, setEmail] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const hashPasswordSHA1 = async (pw) => {
    const encoder = new TextEncoder();
    const data = encoder.encode(pw);
    const hashBuffer = await crypto.subtle.digest('SHA-1', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  };

  const handleCheck = async (e) => {
    e.preventDefault();
    if (!password.trim()) return;

    setLoading(true);
    setResult(null);

    try {
      // 1. Zxcvbn Local Evaluation
      const userContext = [name, username, dob, email].filter(Boolean).map(val => val.trim());
      const zxcvbnResult = zxcvbn(password, userContext);
      
      const usesPersonalInfo = userContext.some(info => info.length >= 3 && password.toLowerCase().includes(info.toLowerCase()));
      
      let aiScore = zxcvbnResult.score;
      let feedback = [];
      if (zxcvbnResult.feedback.warning) feedback.push(zxcvbnResult.feedback.warning);
      feedback = feedback.concat(zxcvbnResult.feedback.suggestions);

      if (aiScore < 4 && feedback.length === 0) feedback.push("Add more random words, numbers, or symbols to improve strength.");
      if (aiScore === 4 && feedback.length === 0) feedback.push("This password is highly secure and unpredictable!");

      // 2. Hash Password Locally & Split
      const sha1Hash = await hashPasswordSHA1(password);
      const prefix = sha1Hash.substring(0, 5);
      const suffix = sha1Hash.substring(5);

      // 3. Send ONLY API Prefix to Backend Proxy
      const response = await fetch(`http://localhost:8000/api/password/breach-check/${prefix}`);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      
      // Backend returns a list of matching hashes from HIBP: { suffixes: [{hash_suffix, count}, ...] }
      const data = await response.json();
      
      // 4. Local Check for Breach
      let breachCount = 0;
      let breached = false;
      
      const match = data.suffixes.find(s => s.hash_suffix === suffix);
      if (match) {
         breached = true;
         breachCount = match.count;
      }

      // 5. Final Verdict calculation
      let finalVerdict = false;
      let userMessage = "";
      
      if (breached) {
        finalVerdict = false;
        userMessage = "🚨 DANGER: This password has been found in known data breaches. Change it immediately!";
      } else if (aiScore < 4) {
        finalVerdict = false;
        if (usesPersonalInfo) {
            userMessage = `⚠️ WARNING: Security Score ${aiScore}/4. This password contains your personal information, making it extremely easy to hack.`;
        } else {
            userMessage = `⚠️ WARNING: Security Score ${aiScore}/4. This password is too predictable or common. Please use a stronger phrase.`;
        }
      } else {
        finalVerdict = true;
        userMessage = "✅ SAFE: This is a strong, highly secure password that has never been breached.";
      }

      setResult({
        final_verdict: finalVerdict,
        user_message: userMessage,
        strength_analysis: {
           score: aiScore,
           max_score: 4,
           feedback: feedback,
           estimated_guesses_to_crack: zxcvbnResult.guesses
        },
        breach_check: {
           breached: breached,
           breach_count: breachCount
        }
      });

    } catch (error) {
      console.error("Failed to check password:", error);
      // Fallback for UI testing if backend is unreachable
      setResult({
          final_verdict: false,
          user_message: "⚠️ Error contacting the Cerberus API.",
          strength_analysis: { score: 0, max_score: 4, feedback: ["API Connection Failed."], estimated_guesses_to_crack: 0 },
          breach_check: { breached: false, breach_count: 0 }
      });
    } finally {
      setLoading(false);
    }
  };

  const renderStrengthMeter = (score, maxScore) => {
    const segments = [];
    for (let i = 1; i <= maxScore; i++) {
        let colorClass = "bg-gray-200 dark:bg-slate-700";
        if (i <= score) {
            if (score <= 1) colorClass = "bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]";
            else if (score <= 2) colorClass = "bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.5)]";
            else if (score <= 3) colorClass = "bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.5)]";
            else colorClass = "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]";
        }
        segments.push(
            <div key={i} className={`h-2.5 flex-1 rounded-sm ${colorClass} transition-all duration-500`}></div>
        );
    }
    return <div className="flex space-x-1.5 mt-2">{segments}</div>;
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 transition-colors duration-300">
      {/* Header */}
      <div className="bg-slate-50 dark:bg-slate-800 border-b border-gray-100 dark:border-slate-700 p-6 flex items-center space-x-3 transition-colors duration-300">
        <div className="p-2 bg-cyan-100 dark:bg-cyan-900/40 text-cyan-700 dark:text-cyan-400 rounded-lg">
          <Key size={24} />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white transition-colors duration-300">Password Strength Evaluator</h2>
          <p className="text-sm text-gray-500 dark:text-slate-400 font-medium transition-colors duration-300">Test complexity and check historic data breaches</p>
        </div>
      </div>

      {/* Input Section */}
      <div className="p-6 border-b border-gray-100 dark:border-slate-800 transition-colors duration-300">
        <form onSubmit={handleCheck} className="flex flex-col space-y-4">
          <div>
            <label htmlFor="password-input" className="sr-only">Password</label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Shield className="h-5 w-5 text-gray-400 dark:text-slate-500 group-focus-within:text-cyan-500 dark:group-focus-within:text-cyan-400 transition-colors" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                id="password-input"
                className="block w-full pl-10 pr-10 py-3 border border-gray-300 dark:border-slate-700 rounded-md leading-5 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 dark:focus:ring-cyan-500 focus:border-cyan-500 dark:focus:border-cyan-500 sm:text-sm font-mono tracking-wider transition-colors shadow-sm dark:shadow-slate-900/20"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300 focus:outline-none transition-colors"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Advanced Context Section */}
          <div className="border border-gray-200 dark:border-slate-700 rounded-md overflow-hidden transition-colors">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-slate-800/50 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              <div className="flex items-center space-x-2">
                <User className="h-4 w-4 text-gray-500 dark:text-slate-400" />
                <span className="text-sm font-medium text-gray-700 dark:text-slate-300">Personal Context (Optional)</span>
              </div>
              {showAdvanced ? (
                <ChevronUp className="h-4 w-4 text-gray-500 dark:text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-gray-500 dark:text-slate-400" />
              )}
            </button>
            
            {showAdvanced && (
              <div className="p-4 bg-white dark:bg-slate-800/30 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-gray-200 dark:border-slate-700 transition-colors">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 dark:text-slate-400">Full Name</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="h-4 w-4 text-gray-400 dark:text-slate-500 group-focus-within:text-cyan-500" />
                    </div>
                    <input
                      type="text"
                      className="block w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 sm:text-sm shadow-sm"
                      placeholder="John Doe"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      disabled={loading}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 dark:text-slate-400">Username</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-gray-400 dark:text-slate-500 font-bold group-focus-within:text-cyan-500">@</span>
                    </div>
                    <input
                      type="text"
                      className="block w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 sm:text-sm shadow-sm"
                      placeholder="johndoe88"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      disabled={loading}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 dark:text-slate-400">Date of Birth</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Calendar className="h-4 w-4 text-gray-400 dark:text-slate-500 group-focus-within:text-cyan-500" />
                    </div>
                    <input
                      type="text"
                      className="block w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 sm:text-sm shadow-sm"
                      placeholder="YYYY-MM-DD or 1990"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      disabled={loading}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 dark:text-slate-400">Email Address</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail className="h-4 w-4 text-gray-400 dark:text-slate-500 group-focus-within:text-cyan-500" />
                    </div>
                    <input
                      type="email"
                      className="block w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 sm:text-sm shadow-sm"
                      placeholder="john@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={loading}
                    />
                  </div>
                </div>
                <div className="col-span-1 md:col-span-2 mt-2 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-md border border-amber-100 dark:border-amber-800/30 text-xs text-amber-800 dark:text-amber-300 flex items-start space-x-2">
                  <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                  <p>Our AI will check if your password contains these predictably guessable inputs to test against targeted social engineering attacks.</p>
                </div>
              </div>
            )}
          </div>
          <button
            type="submit"
            disabled={loading || !password.trim()}
            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-md shadow-cyan-500/20 dark:shadow-cyan-900/20 text-sm font-bold text-white bg-cyan-600 hover:bg-cyan-700 dark:bg-cyan-600 dark:hover:bg-cyan-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 dark:focus:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {loading ? (
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : "Check Password"}
          </button>
        </form>
      </div>

      {/* Results Section */}
      <div className="p-6 bg-gray-50 dark:bg-slate-950/50 flex-grow transition-colors duration-300">
        {!result && !loading && (
          <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-slate-600 space-y-3 py-10 transition-colors">
            <Activity className="h-12 w-12 opacity-20" />
            <p className="text-sm font-medium">Awaiting password input for analysis...</p>
          </div>
        )}

        {result && !loading && (
          <div className="space-y-6 animate-in slide-in-from-bottom-2 fade-in duration-500">
            {/* Final Verdict Banner */}
            <div className={`w-full p-4 rounded-lg flex items-start space-x-3 shadow-md border transition-colors ${
                result.breach_check.breached ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-300' : 
                result.final_verdict ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300' : 
                'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-300'
            }`}>
              <div className="mt-0.5 flex-shrink-0">
                {result.breach_check.breached ? <ShieldAlert className="h-6 w-6 text-rose-600 dark:text-rose-500" /> : 
                 result.final_verdict ? <CheckCircle className="h-6 w-6 text-emerald-600 dark:text-emerald-400" /> : 
                 <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-500" />}
              </div>
              <div>
                <h3 className="text-base font-bold uppercase tracking-wide">
                  {result.breach_check.breached ? "Critical Vulnerability" : 
                   result.final_verdict ? "Secure Password" : "Improvement Needed"}
                </h3>
                <p className={`mt-1 text-sm font-semibold ${
                    result.breach_check.breached ? 'text-rose-800 dark:text-rose-200' : 
                    result.final_verdict ? 'text-emerald-800 dark:text-emerald-200' : 'text-amber-800 dark:text-amber-200'
                }`}>
                  {result.user_message}
                </p>
              </div>
            </div>

            {/* Strength Analysis Section */}
            <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden shadow-sm transition-colors duration-300">
                <div className="px-4 py-3 border-b border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/80 flex items-center space-x-2 transition-colors">
                  <Zap className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">Strength Analysis</h4>
                </div>
                <div className="p-4 space-y-5">
                    {/* Meter */}
                    <div>
                        <div className="flex justify-between items-baseline mb-1">
                            <span className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Complexity Score</span>
                            <span className="text-lg font-black text-gray-900 dark:text-white transition-colors">{result.strength_analysis.score} <span className="text-gray-400 dark:text-slate-500 font-medium text-sm">/ {result.strength_analysis.max_score}</span></span>
                        </div>
                        {renderStrengthMeter(result.strength_analysis.score, result.strength_analysis.max_score)}
                    </div>

                    {/* Guesses */}
                    <div className="bg-slate-50 dark:bg-slate-900/50 border border-gray-100 dark:border-slate-700 rounded-md p-3 flex justify-between items-center transition-colors">
                         <span className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">Est. Guesses to Crack</span>
                         <span className="text-base font-bold font-mono text-gray-900 dark:text-cyan-300 transition-colors">
                             {result.strength_analysis.estimated_guesses_to_crack.toLocaleString()}
                         </span>
                    </div>

                    {/* Feedback */}
                    {result.strength_analysis.feedback && result.strength_analysis.feedback.length > 0 && (
                         <div>
                             <h5 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">Feedback</h5>
                             <ul className="space-y-1.5">
                                 {result.strength_analysis.feedback.map((item, idx) => (
                                     <li key={idx} className="flex items-start text-sm text-gray-700 dark:text-slate-300 transition-colors">
                                         <span className="text-cyan-500 dark:text-cyan-400 mr-2 font-bold">•</span>
                                         {item}
                                     </li>
                                 ))}
                             </ul>
                         </div>
                    )}
                </div>
            </div>

            {/* Breach Check Section */}
            <div className={`rounded-lg overflow-hidden shadow-sm transition-all duration-300 ${
                result.breach_check.breached ? 'bg-rose-50 dark:bg-rose-950/30 border border-rose-500 dark:border-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.3)]' : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700'
            }`}>
              <div className={`px-4 py-3 border-b flex items-center justify-between transition-colors ${
                  result.breach_check.breached ? 'border-rose-200 dark:border-rose-800/50 bg-rose-100 dark:bg-rose-900/40' : 'border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/80'
              }`}>
                <div className="flex items-center space-x-2">
                  <ShieldAlert className={`h-5 w-5 ${result.breach_check.breached ? 'text-rose-700 dark:text-rose-400' : 'text-gray-500 dark:text-slate-400'}`} />
                  <h4 className={`text-sm font-bold ${result.breach_check.breached ? 'text-rose-900 dark:text-rose-100' : 'text-gray-900 dark:text-white'}`}>Database Breach Verify</h4>
                </div>
                <span className={`px-2.5 py-0.5 rounded text-xs font-black uppercase tracking-widest border ${
                  result.breach_check.breached ? 'bg-rose-600 dark:bg-rose-500 text-white border-rose-700 dark:border-rose-400 shadow-sm animate-pulse' : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                }`}>
                  {result.breach_check.breached ? "HACKED" : "Safe"}
                </span>
              </div>
              <div className="p-4 flex items-center justify-between">
                <div>
                   <p className={`text-xs font-semibold uppercase tracking-wider mb-1 ${result.breach_check.breached ? 'text-rose-700 dark:text-rose-400' : 'text-gray-500 dark:text-slate-400'}`}>
                       Times Found in Breaches
                   </p>
                   <p className={`text-3xl font-black ${result.breach_check.breached ? 'text-rose-700 dark:text-rose-400 font-mono tracking-tighter' : 'text-gray-900 dark:text-white'}`}>
                       {result.breach_check.breach_count.toLocaleString()}
                   </p>
                </div>
                {result.breach_check.breached && (
                     <div className="hidden sm:block text-right text-xs font-semibold text-rose-600 dark:text-rose-400 opacity-90 max-w-[150px] leading-tight">
                         This password has been exposed in known data leaks. Do not use it.
                     </div>
                )}
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
