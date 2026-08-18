import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { KeyRound, ShieldCheck, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { fetchApi } from '../api';

export default function SetupPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  
  const initialIdentifier = searchParams.get('identifier') || '';
  const isAutoSent = searchParams.get('msg') === 'auto_sent';

  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [setupCode, setSetupCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(isAutoSent ? 'Setup code automatically sent to your registered email.' : '');
  const [loading, setLoading] = useState(false);

  // If auto-sent, we skip the request step and jump to verify, but we can just show the request step with success message and allow them to proceed or we can auto-switch to verify.
  // Actually, if auto-sent, it's better to jump straight to verify.
  useState(() => {
    if (isAutoSent) {
      setStep('verify');
    }
  });

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await fetchApi('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ identifier })
      });
      setSuccess('Setup code has been sent to your registered email.');
      setStep('verify');
    } catch (err: any) {
      setError(err.message || 'Failed to request code. Check your identifier.');
    } finally {
      setLoading(false);
    }
  };

  const handleSetupPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await fetchApi('/auth/setup-password', {
        method: 'POST',
        body: JSON.stringify({ identifier, setup_code: setupCode, new_password: newPassword })
      });
      setSuccess('Password setup successfully! Redirecting to login...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to setup password. Invalid code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center relative overflow-hidden p-6 font-sans">
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[#070b14]/70 backdrop-blur-[2px]"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#070b14] via-transparent to-transparent"></div>
      </div>

      <div className="absolute z-0 top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-indigo-500/10 rounded-full blur-[150px] pointer-events-none"></div>
      
      <div className="relative z-10 w-full max-w-md animate-in fade-in zoom-in duration-500">
        <button 
          onClick={() => navigate('/login')}
          className="flex items-center gap-2 text-slate-400 hover:text-white mb-8 transition-colors text-sm font-medium"
        >
          &larr; Back to Login
        </button>

        <div className="bg-[#0c1222]/80 backdrop-blur-xl border border-indigo-500/30 rounded-[2rem] p-8 sm:p-10 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/20 flex items-center justify-center mb-8 border border-indigo-400/20">
            <KeyRound className="w-7 h-7 text-indigo-400" />
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-bold tracking-tight text-white mb-2">
              Setup Password
            </h2>
            <p className="text-sm text-slate-400">
              {step === 'request' ? 'Enter your Faculty Code, Section Name, or Email to receive a setup code.' : 'Enter the setup code sent to your email and choose a new password.'}
            </p>
          </div>

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 flex items-start gap-3 mb-6">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <p className="text-sm text-rose-400 font-medium">{error}</p>
            </div>
          )}

          {success && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 flex items-start gap-3 mb-6">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-sm text-emerald-400 font-medium">{success}</p>
            </div>
          )}

          {step === 'request' ? (
            <form className="space-y-5" onSubmit={handleRequestCode}>
              <div>
                <label className="block text-[11px] font-extrabold text-indigo-400 uppercase tracking-widest mb-1.5 ml-1">Identifier</label>
                <input type="text" required 
                  className="block w-full rounded-xl border border-slate-700/50 py-3.5 px-4 text-white shadow-none placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 bg-slate-900/50 transition-all duration-300 text-sm font-medium"
                  placeholder="e.g. FAC001, CSE-A, or email"
                  value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
              </div>
              <div className="pt-6">
                <button type="submit" disabled={loading} className="group flex w-full justify-center items-center gap-2 rounded-xl px-4 py-3.5 text-sm font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-900/50 disabled:opacity-50">
                  <span>{loading ? 'Sending...' : 'Request Code'}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </form>
          ) : (
            <form className="space-y-5" onSubmit={handleSetupPassword}>
              <div>
                <label className="block text-[11px] font-extrabold text-indigo-400 uppercase tracking-widest mb-1.5 ml-1">Setup Code</label>
                <input type="text" required 
                  className="block w-full rounded-xl border border-slate-700/50 py-3.5 px-4 text-white shadow-none placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 bg-slate-900/50 transition-all duration-300 text-sm font-medium tracking-widest"
                  placeholder="6-Digit Code"
                  value={setupCode} onChange={(e) => setSetupCode(e.target.value.toUpperCase())} />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-indigo-400 uppercase tracking-widest mb-1.5 ml-1">New Password</label>
                <input type="password" required minLength={6}
                  className="block w-full rounded-xl border border-slate-700/50 py-3.5 px-4 text-white shadow-none placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 bg-slate-900/50 transition-all duration-300 text-sm font-medium"
                  placeholder="••••••••"
                  value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              </div>
              <div className="pt-6">
                <button type="submit" disabled={loading} className="group flex w-full justify-center items-center gap-2 rounded-xl px-4 py-3.5 text-sm font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/50 disabled:opacity-50">
                  <span>{loading ? 'Saving...' : 'Set Password'}</span>
                  <ShieldCheck className="w-4 h-4 group-hover:scale-110 transition-transform" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
