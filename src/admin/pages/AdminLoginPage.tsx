import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MailCheck,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { ZeenkartLogo } from '../../components/storefront/ZeenkartSplashAndOnboarding';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../../firebase/config';
import { useDocumentSeo } from '../../hooks/useDocumentTitle';
import {
  checkIsAdmin,
  formatAuthError,
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
  requestPasswordReset,
  resendVerificationEmail,
} from '../../services/authService';

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.29a12 12 0 0 0 0 10.8l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.6l4 3.1c.94-2.84 3.59-4.95 6.71-4.95Z"
      />
    </svg>
  );
}

export function AdminLoginPage() {
  const { user, isAdmin, loading: authLoading, refreshAdminStatus } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const fromPath =
    (location.state as { from?: string } | null)?.from &&
    (location.state as { from?: string }).from!.startsWith('/admin') &&
    (location.state as { from?: string }).from !== '/admin/login'
      ? (location.state as { from: string }).from
      : '/admin';

  const [email, setEmail] = useState(BOOTSTRAPPED_ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  useDocumentSeo({
    title: 'Admin Portal Login — Zeenkart',
    description: 'Standalone Zeenkart Admin Panel login portal.',
  });

  useEffect(() => {
    if (!authLoading && user && isAdmin) {
      navigate(fromPath, { replace: true });
    }
  }, [authLoading, user, isAdmin, fromPath, navigate]);

  const isAdminEmailUnverified =
    Boolean(user) &&
    user?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
    !user?.emailVerified;

  const finalizeAdminAccess = async (signedInUser: NonNullable<typeof user>) => {
    const allowed = await checkIsAdmin(signedInUser);
    if (allowed) {
      await refreshAdminStatus();
      showToast('Welcome to Zeenkart Admin Panel!', 'success');
      navigate(fromPath, { replace: true });
      return;
    }

    if (
      signedInUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
      !signedInUser.emailVerified
    ) {
      setInfoMessage(
        'Your Admin email is not verified yet. Tap "Continue with Google" below for instant verified login, or click "Send Verification Email".'
      );
      return;
    }

    await logoutUser();
    setError('Access denied. Only authorized Admin accounts can sign in to the Admin Panel.');
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your Admin Email ID and Password.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await loginWithEmail(trimmedEmail, password);
      await finalizeAdminAccess(signedInUser);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAdminLogin = async () => {
    setError('');
    setInfoMessage('');
    setGoogleBusy(true);
    try {
      const signedInUser = await loginWithGoogle();
      await finalizeAdminAccess(signedInUser);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setGoogleBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    setError('');
    setInfoMessage('');
    const targetEmail = email.trim();
    if (!targetEmail || !targetEmail.includes('@')) {
      setError('Enter your Admin Email ID above first, then click "Set / Reset Password".');
      return;
    }
    setResetBusy(true);
    try {
      await requestPasswordReset(targetEmail);
      setInfoMessage(
        `Password setup / reset link sent to ${targetEmail}. Check your inbox (and spam folder) to set your Admin Password, then sign in above.`
      );
      showToast('Password reset link sent!', 'success');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setResetBusy(false);
    }
  };

  const handleResendVerification = async () => {
    setError('');
    setVerifyBusy(true);
    try {
      await resendVerificationEmail();
      setInfoMessage(
        `Verification link sent to ${user?.email}. Click the link in your inbox, then tap "Refresh Access".`
      );
      showToast('Verification email sent!', 'success');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleRefreshAccess = async () => {
    setVerifyBusy(true);
    setError('');
    try {
      await refreshAdminStatus();
    } finally {
      setVerifyBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F172A] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md">
        {/* Standalone Admin Brand Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="inline-flex items-center gap-2.5 bg-white/10 border border-white/15 rounded-2xl px-4 py-2.5 mb-3">
            <ZeenkartLogo size="sm" />
            <div className="text-left">
              <p className="text-sm font-extrabold text-white tracking-tight leading-none">
                Zeenkart Admin
              </p>
              <p className="text-[11px] text-emerald-300 font-medium mt-0.5">
                Standalone Operations Portal
              </p>
            </div>
          </div>
        </div>

        {/* Clean Single-Purpose Admin Sign In Card (No Create Account Option) */}
        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden">
          <div className="bg-[#115E59] px-6 py-5 text-white flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-snug">Admin Panel Sign In</h1>
              <p className="text-xs text-emerald-100/85 mt-0.5">
                Sign in with your authorized Admin account
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-7">
            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800 leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {infoMessage && (
              <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-900 leading-relaxed">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                <span>{infoMessage}</span>
              </div>
            )}

            {isAdminEmailUnverified && (
              <div className="mb-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={verifyBusy}
                  className="flex-1 py-2 px-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold hover:bg-amber-100 inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  <MailCheck className="w-3.5 h-3.5" />
                  Send Verification Email
                </button>
                <button
                  type="button"
                  onClick={handleRefreshAccess}
                  disabled={verifyBusy}
                  className="py-2 px-3 rounded-xl border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${verifyBusy ? 'animate-spin' : ''}`} />
                  Refresh Access
                </button>
              </div>
            )}

            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-email-id"
                  className="block text-xs font-bold text-slate-800 mb-1.5"
                >
                  Admin Email ID
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-email-id"
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter Admin Email ID"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#115E59] focus:ring-2 focus:ring-[#115E59]/15"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="admin-password" className="text-xs font-bold text-slate-800">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={handlePasswordReset}
                    disabled={resetBusy}
                    className="text-xs font-semibold text-[#115E59] hover:underline disabled:opacity-50"
                  >
                    {resetBusy ? 'Sending link...' : 'Set / Reset Password?'}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter Admin Password"
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#115E59] focus:ring-2 focus:ring-[#115E59]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || googleBusy}
                className="w-full py-3 px-4 bg-[#115E59] hover:bg-[#0F766E] text-white text-sm font-bold rounded-xl shadow-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
              >
                <ShieldCheck className="w-4 h-4" />
                {submitting ? 'Signing In...' : 'Sign In to Admin Panel'}
              </button>
            </form>

            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 text-slate-400 font-medium">or instant access</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleAdminLogin}
              disabled={submitting || googleBusy}
              className="w-full py-2.5 px-4 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2.5"
            >
              <GoogleIcon />
              {googleBusy ? 'Connecting Google Admin...' : 'Continue with Google (Admin)'}
            </button>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Authorized Admin Access Only</span>
              <span className="font-mono text-slate-400">/admin</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
