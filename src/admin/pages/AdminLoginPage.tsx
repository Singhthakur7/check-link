import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { ZeenkartLogo } from '../../components/storefront/ZeenkartSplashAndOnboarding';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useToast } from '../../context/ToastContext';
import { useDocumentSeo } from '../../hooks/useDocumentTitle';

export function AdminLoginPage() {
  const {
    isAdminPortalAuthenticated,
    authMode,
    statusLoading,
    loginAdminPortal,
    setupAdminPortal,
    refreshPortalStatus,
  } = useAdminAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const fromPath =
    (location.state as { from?: string } | null)?.from &&
    (location.state as { from?: string }).from!.startsWith('/admin') &&
    (location.state as { from?: string }).from !== '/admin/login'
      ? (location.state as { from: string }).from
      : '/admin';

  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useDocumentSeo({
    title: 'Admin Portal Login — Zeenkart',
    description: 'Standalone Zeenkart Admin Panel login portal.',
  });

  useEffect(() => {
    if (isAdminPortalAuthenticated) {
      navigate(fromPath, { replace: true });
    }
  }, [isAdminPortalAuthenticated, fromPath, navigate]);

  const isFirstRunSetup = authMode === 'unconfigured';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedUserId = userId.trim();
    if (!trimmedUserId || !password) {
      setError('Please enter both Admin User ID and Password.');
      return;
    }

    if (isFirstRunSetup) {
      if (!/^[a-zA-Z0-9._@-]{3,40}$/.test(trimmedUserId)) {
        setError('Admin User ID must be 3–40 characters (letters, numbers, ., _, @, or -).');
        return;
      }
      if (password.length < 8) {
        setError('Admin Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please re-enter carefully.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isFirstRunSetup) {
        await setupAdminPortal(trimmedUserId, password);
        showToast('Admin User ID & Password created! Welcome to Zeenkart Admin.', 'success');
      } else {
        await loginAdminPortal(trimmedUserId, password);
        showToast('Admin login successful!', 'success');
      }
      navigate(fromPath, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Admin authentication failed.';
      setError(msg);
      if (msg.toLowerCase().includes('already') || msg.toLowerCase().includes('not set up')) {
        void refreshPortalStatus();
      }
    } finally {
      setSubmitting(false);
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

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden">
          <div className="bg-[#115E59] px-6 py-5 text-white flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              {isFirstRunSetup ? (
                <KeyRound className="w-5 h-5 text-emerald-200" />
              ) : (
                <ShieldCheck className="w-5 h-5 text-emerald-200" />
              )}
            </div>
            <div>
              <h1 className="text-lg font-bold leading-snug">
                {statusLoading
                  ? 'Checking Admin Portal...'
                  : isFirstRunSetup
                  ? 'Create Admin User ID & Password'
                  : 'Admin Panel Sign In'}
              </h1>
              <p className="text-xs text-emerald-100/85 mt-0.5">
                {statusLoading
                  ? 'Connecting to secure authentication server'
                  : isFirstRunSetup
                  ? 'First-time setup: Choose your private Admin User ID and Password'
                  : 'Enter your Admin User ID and Password to open the dashboard'}
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-7">
            {statusLoading ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-8 h-8 border-2 border-[#115E59] border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-medium text-slate-500">
                  Verifying Admin Portal configuration...
                </p>
              </div>
            ) : (
              <>
                {isFirstRunSetup && (
                  <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 leading-relaxed">
                    <strong>One-Time Admin Setup:</strong> Set your own Admin User ID and strong
                    password below. For permanent credentials across deployments, you can also set{' '}
                    <code className="font-mono font-semibold">ADMIN_USER_ID</code> and{' '}
                    <code className="font-mono font-semibold">ADMIN_PASSWORD</code> in Settings →
                    Secrets.
                  </div>
                )}

                {error && (
                  <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800 leading-relaxed">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="admin-user-id"
                      className="block text-xs font-bold text-slate-800 mb-1.5"
                    >
                      Admin User ID
                    </label>
                    <div className="relative">
                      <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="admin-user-id"
                        type="text"
                        required
                        autoComplete="username"
                        value={userId}
                        onChange={(e) => setUserId(e.target.value)}
                        placeholder={isFirstRunSetup ? 'e.g. admin or zeenkart_owner' : 'Enter Admin User ID'}
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#115E59] focus:ring-2 focus:ring-[#115E59]/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-password"
                      className="block text-xs font-bold text-slate-800 mb-1.5"
                    >
                      {isFirstRunSetup ? 'Create Password (min 8 characters)' : 'Password'}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="admin-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={isFirstRunSetup ? 'Choose a strong password' : 'Enter Admin Password'}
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

                  {isFirstRunSetup && (
                    <div>
                      <label
                        htmlFor="admin-confirm-password"
                        className="block text-xs font-bold text-slate-800 mb-1.5"
                      >
                        Confirm Password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="admin-confirm-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter your password"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#115E59] focus:ring-2 focus:ring-[#115E59]/15"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 px-4 bg-[#115E59] hover:bg-[#0F766E] text-white text-sm font-bold rounded-xl shadow-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {submitting
                      ? isFirstRunSetup
                        ? 'Creating Admin Credentials...'
                        : 'Verifying Credentials...'
                      : isFirstRunSetup
                      ? 'Save Credentials & Open Admin Panel'
                      : 'Sign In to Admin Panel'}
                  </button>
                </form>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Restricted Access · Server Verified</span>
                  <span className="font-mono text-slate-400">/admin</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
