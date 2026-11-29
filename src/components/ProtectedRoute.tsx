import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, LogOut, MailCheck, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../firebase/config';
import {
  formatAuthError,
  loginWithGoogle,
  logoutUser,
  resendVerificationEmail,
} from '../services/authService';
import { LoadingSkeleton } from './ui/CommonUI';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  return <>{children}</>;
}

export function AdminProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading, refreshAdminStatus } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [busyAction, setBusyAction] = useState<'google' | 'verify' | 'refresh' | 'switch' | null>(
    null
  );
  const [actionMsg, setActionMsg] = useState('');

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F766E]">
            <ShieldCheck className="w-5 h-5 animate-pulse" />
            Verifying Admin Access...
          </div>
          <LoadingSkeleton rows={3} />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (!isAdmin) {
    const isAdminEmailUnverified =
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() && !user.emailVerified;

    const handleGoogleAdminLogin = async () => {
      setBusyAction('google');
      setActionMsg('');
      try {
        await loginWithGoogle();
        await refreshAdminStatus();
        showToast('Signed in with Google! Checking Admin access...', 'success');
      } catch (err) {
        setActionMsg(formatAuthError(err));
      } finally {
        setBusyAction(null);
      }
    };

    const handleResendVerify = async () => {
      setBusyAction('verify');
      setActionMsg('');
      try {
        await resendVerificationEmail();
        setActionMsg(
          `Verification link sent to ${user.email}. Click the link in your inbox, then tap "Refresh Admin Access" below.`
        );
        showToast('Verification email sent!', 'success');
      } catch (err) {
        setActionMsg(formatAuthError(err));
      } finally {
        setBusyAction(null);
      }
    };

    const handleRefreshAccess = async () => {
      setBusyAction('refresh');
      setActionMsg('');
      try {
        await refreshAdminStatus();
        showToast('Checked latest admin permissions', 'info');
      } finally {
        setBusyAction(null);
      }
    };

    const handleSwitchAccount = async () => {
      setBusyAction('switch');
      try {
        await logoutUser();
        navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
      } finally {
        setBusyAction(null);
      }
    };

    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm text-center">
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 ${
              isAdminEmailUnverified
                ? 'bg-amber-50 text-amber-700'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {isAdminEmailUnverified ? (
              <MailCheck className="w-6 h-6" />
            ) : (
              <ShieldAlert className="w-6 h-6" />
            )}
          </div>

          <h1 className="text-xl font-bold text-slate-900 mb-2">
            {isAdminEmailUnverified ? 'Verify Admin Email to Open Panel' : 'Admin Sign-In Required'}
          </h1>

          {isAdminEmailUnverified ? (
            <p className="text-xs sm:text-sm text-slate-600 mb-5 leading-relaxed">
              You are signed in with the admin email{' '}
              <strong className="text-slate-900">{user.email}</strong>, but your email is not
              verified yet. Tap <strong>Continue with Google</strong> for instant one-click
              verification, or verify via email.
            </p>
          ) : (
            <p className="text-xs sm:text-sm text-slate-600 mb-5 leading-relaxed">
              Currently signed in as{' '}
              <strong className="text-slate-900">
                {user.email || user.phoneNumber || 'Guest User'}
              </strong>
              . Please sign in with your authorized Zeenkart Admin account (
              <span className="font-mono text-xs text-[#0F766E]">{BOOTSTRAPPED_ADMIN_EMAIL}</span>)
              to open the Admin Panel.
            </p>
          )}

          {actionMsg && (
            <div className="mb-4 p-3 rounded-xl bg-[#F0FDF9] border border-[#D1FAE5] text-xs text-[#115E59] text-left leading-relaxed">
              {actionMsg}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleGoogleAdminLogin}
              disabled={busyAction !== null}
              className="w-full py-2.5 px-4 bg-[#0F766E] text-white text-sm font-bold rounded-xl hover:bg-[#115E59] flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              {busyAction === 'google'
                ? 'Connecting Google Admin...'
                : 'Continue with Google (Admin Login)'}
            </button>

            {isAdminEmailUnverified && (
              <button
                type="button"
                onClick={handleResendVerify}
                disabled={busyAction !== null}
                className="w-full py-2.5 px-4 bg-[#FDF2F8] border border-pink-200 text-[#9F2089] text-xs font-bold rounded-xl hover:bg-[#FCE7F3] flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <MailCheck className="w-4 h-4" />
                {busyAction === 'verify' ? 'Sending...' : 'Send Verification Link to Email'}
              </button>
            )}

            <button
              type="button"
              onClick={handleRefreshAccess}
              disabled={busyAction !== null}
              className="w-full py-2.5 px-4 border border-slate-300 text-slate-800 text-xs font-semibold rounded-xl hover:bg-slate-50 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busyAction === 'refresh' ? 'animate-spin' : ''}`} />
              Refresh Admin Access
            </button>

            <button
              type="button"
              onClick={handleSwitchAccount}
              disabled={busyAction !== null}
              className="w-full py-2.5 px-4 border border-slate-200 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-50 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <LogOut className="w-3.5 h-3.5" />
              Switch Account / Login with Email &amp; Password
            </button>

            <Link
              to="/"
              className="block w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 pt-2"
            >
              ← Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
