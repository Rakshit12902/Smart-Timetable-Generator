import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchApi } from '../api';
import { KeyRound, ArrowRight, Loader2, AlertCircle } from 'lucide-react';

export default function LinkAccount() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  
  const [accessCode, setAccessCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Extract details from URL
  const searchParams = new URLSearchParams(location.search);
  const email = searchParams.get('email');
  const provider = searchParams.get('provider');
  const firstName = searchParams.get('firstName') || '';
  const lastName = searchParams.get('lastName') || '';
  const portal = searchParams.get('portal') || 'Admin';

  useEffect(() => {
    if (!email || !provider) {
      navigate('/login?error=Missing+Linking+Parameters', { replace: true });
    }
  }, [email, provider, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessCode.trim()) {
      setError('Please enter your access code.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetchApi('/auth/link-account', {
        method: 'POST',
        body: JSON.stringify({
          email,
          provider,
          first_name: firstName,
          last_name: lastName,
          access_code: accessCode.trim(),
          portal,
        }),
      });

      if (response.access_token && response.user) {
        // Success!
        login(response.access_token, response.user);
        
        // Navigate based on role
        if (response.user.role === 'Admin') {
          navigate('/dashboard', { replace: true });
        } else {
          navigate('/timetable', { replace: true });
        }
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (err: any) {
      console.error('Linking error:', err);
      setError(err.message || 'Failed to link account. Please check your access code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b14] relative overflow-hidden flex items-center justify-center p-4">
      {/* Background gradients */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-emerald-500/20 rounded-full blur-[120px] opacity-50 mix-blend-screen pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[150px] opacity-50 mix-blend-screen pointer-events-none" />
      
      <div className="relative w-full max-w-md">
        <div className="bg-[#0f1629]/80 backdrop-blur-xl border border-slate-800/60 rounded-2xl p-8 shadow-2xl relative overflow-hidden group">
          {/* Subtle border glow effect */}
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-transparent to-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
          
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mb-6 ring-1 ring-emerald-500/20">
              <KeyRound className="w-8 h-8 text-emerald-400" />
            </div>
            
            <h1 className="text-2xl font-bold text-white mb-2 text-center tracking-tight">Link Your Account</h1>
            <p className="text-slate-400 text-center text-sm mb-6 max-w-xs">
              Welcome, <span className="text-emerald-400 font-medium">{firstName || email}</span>! 
              Enter your access code to permanently link your {provider} account to your profile.
            </p>

            {error && (
              <div className="w-full bg-red-500/10 border border-red-500/20 rounded-lg p-3 mb-6 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <p className="text-sm text-red-200">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="w-full space-y-5">
              <div className="space-y-2">
                <label htmlFor="accessCode" className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                  Access Code
                </label>
                <input
                  id="accessCode"
                  type="text"
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  placeholder="e.g. FAC-A8B9-C1X2"
                  className="w-full bg-[#0a0f1c] border border-slate-700/50 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all font-mono tracking-widest text-center"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-semibold py-3 px-4 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(16,185,129,0.2)] hover:shadow-[0_0_25px_rgba(16,185,129,0.3)]"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <span>Link Account & Login</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </form>
            
            <button 
              onClick={() => navigate('/login')}
              className="mt-6 text-sm text-slate-500 hover:text-slate-300 transition-colors"
            >
              Cancel and return to login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
