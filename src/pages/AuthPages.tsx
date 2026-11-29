import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { ConfirmationResult } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Mail,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { ZeenkartLogo } from '../components/storefront/ZeenkartSplashAndOnboarding';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import {
  clearPhoneRecaptcha,
  formatAuthError,
  loginWithEmail,
  loginWithGoogle,
  requestPasswordReset,
  sendIndianPhoneOtp,
  signupWithEmail,
  verifyPhoneOtp,
} from '../services/authService';

type AuthMethodTab = 'phone' | 'email';

function GoogleIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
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

export function LoginPage() {
  const { settings } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/account';

  const isAdminRedirect = redirect.startsWith('/admin');
  const [authTab, setAuthTab] = useState<AuthMethodTab>(isAdminRedirect ? 'email' : 'phone');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Mobile OTP state (real Firebase Phone Auth)
  const [mobileNumber, setMobileNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [resendTimer, setResendTimer] = useState(0);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  useDocumentSeo({
    title: `Sign In — ${settings.storeName}`,
    description: `Sign in to ${settings.storeName} with Mobile OTP, Email & Password, or Google.`,
  });

  useEffect(() => {
    return () => {
      clearPhoneRecaptcha();
    };
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = window.setInterval(() => {
      setResendTimer((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendTimer]);

  const handleGoogle = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      showToast('Signed in to Zeenkart!', 'success');
      navigate(redirect);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }
    setLoading(true);
    try {
      await loginWithEmail(email, password);
      showToast('Welcome back to Zeenkart!', 'success');
      navigate(redirect);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await sendIndianPhoneOtp(mobileNumber, 'zeenkart-recaptcha-container');
      setConfirmation(result);
      setOtpCode('');
      setResendTimer(30);
      showToast(`OTP sent via SMS to +91 ${mobileNumber}`, 'success');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmation) return;
    setError('');
    setLoading(true);
    try {
      await verifyPhoneOtp(confirmation, otpCode);
      showToast('Mobile verified! Welcome to Zeenkart.', 'success');
      navigate(redirect);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-16">
      <div className="border border-[#E5E7EB] rounded-2xl bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-2.5 mb-2">
          <ZeenkartLogo size="sm" />
          <span className="text-sm font-bold text-[#0F766E] tracking-tight">Zeenkart Account</span>
        </div>
        <h1 className="text-2xl font-bold text-[#1F2937] tracking-tight">
          {isAdminRedirect ? 'Admin Panel Sign In' : 'Sign In'}
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B] mt-1">
          {isAdminRedirect
            ? 'Sign in with your verified Zeenkart Admin Google or Email account to manage orders, tracking, and store settings.'
            : 'Access your orders, wishlist, saved addresses, and exclusive deals.'}
        </p>

        {isAdminRedirect && (
          <div className="mt-4 p-3 rounded-xl bg-[#F0FDF9] border border-[#D1FAE5] text-xs text-[#115E59] leading-relaxed">
            <strong>Tip:</strong> For fastest access to the Admin Panel, click{' '}
            <strong>Continue with Google</strong> below using your admin email.
          </div>
        )}

        {error && (
          <div className="mt-5 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-2.5 text-xs text-[#991B1B] leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#E85D4F]" />
            <span>{error}</span>
          </div>
        )}

        {/* Auth Method Toggle: Mobile OTP vs Email & Password */}
        <div className="mt-6 grid grid-cols-2 gap-1.5 p-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl">
          <button
            type="button"
            onClick={() => {
              setAuthTab('phone');
              setError('');
            }}
            className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              authTab === 'phone'
                ? 'bg-[#0F766E] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#1F2937]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Mobile OTP
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('email');
              setError('');
            }}
            className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              authTab === 'email'
                ? 'bg-[#0F766E] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#1F2937]'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            Email &amp; Password
          </button>
        </div>

        {/* Method 1: Mobile Number (+91) OTP */}
        {authTab === 'phone' ? (
          <div className="mt-5">
            {!confirmation ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                    Indian Mobile Number
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3.5 text-sm font-semibold text-[#115E59] bg-[#D1FAE5]/60 border border-r-0 border-[#E5E7EB] rounded-l-lg">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="9876543210"
                      className="flex-1 px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-r-lg font-mono focus:outline-none focus:bg-white focus:border-[#0F766E]"
                    />
                  </div>
                  <p className="text-[11px] text-[#64748B] mt-1.5">
                    We will send a 6-digit verification code via Firebase SMS authentication.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading || mobileNumber.length !== 10}
                  className="w-full py-3 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59] transition-colors disabled:opacity-50"
                >
                  {loading ? 'Sending OTP...' : 'Send OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="p-3 rounded-lg bg-[#F0FDF9] border border-[#D1FAE5] flex items-center justify-between text-xs">
                  <span className="text-[#115E59]">
                    OTP sent to <strong>+91 {mobileNumber}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmation(null);
                      setOtpCode('');
                      setError('');
                    }}
                    className="font-semibold text-[#0F766E] hover:underline"
                  >
                    Change
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                    Enter 6-Digit OTP
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••"
                    className="w-full px-4 py-3 text-center text-lg tracking-[0.4em] font-mono bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="w-full py-3 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59] transition-colors disabled:opacity-50"
                >
                  {loading ? 'Verifying OTP...' : 'Verify & Sign In'}
                </button>

                <div className="text-center text-xs text-[#64748B]">
                  {resendTimer > 0 ? (
                    <span>Resend OTP in {resendTimer}s</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSendOtp()}
                      disabled={loading}
                      className="font-semibold text-[#0F766E] hover:underline"
                    >
                      Resend OTP
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        ) : (
          /* Method 2: Email & Password */
          <form onSubmit={handleEmailSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[#1F2937]">Password</label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-[#0F766E] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#1F2937]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59] transition-colors disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign In with Email'}
            </button>
          </form>
        )}

        {/* Invisible Firebase reCAPTCHA container */}
        <div id="zeenkart-recaptcha-container" />

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E5E7EB]" />
          <span className="text-xs text-[#64748B]">or continue with</span>
          <div className="h-px flex-1 bg-[#E5E7EB]" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={googleLoading}
          className="w-full py-3 px-4 border border-[#E5E7EB] rounded-lg bg-white hover:bg-[#F8FAFC] text-sm font-semibold text-[#1F2937] flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50"
        >
          <GoogleIcon />
          {googleLoading ? 'Connecting...' : 'Continue with Google'}
        </button>

        <p className="mt-6 text-center text-xs text-[#64748B]">
          New to Zeenkart?{' '}
          <Link to="/signup" className="font-bold text-[#0F766E] hover:underline">
            Create an account
          </Link>
        </p>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[#64748B]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#0F766E]" />
          Protected by Firebase Authentication
        </p>
      </div>
    </div>
  );
}

export function SignupPage() {
  const { settings } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [authTab, setAuthTab] = useState<AuthMethodTab>('email');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Mobile OTP signup state
  const [mobileNumber, setMobileNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [resendTimer, setResendTimer] = useState(0);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  useDocumentSeo({
    title: `Create Account — ${settings.storeName}`,
    description: `Join ${settings.storeName} for fast checkout, saved addresses, and live order tracking.`,
  });

  useEffect(() => {
    return () => {
      clearPhoneRecaptcha();
    };
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = window.setInterval(() => {
      setResendTimer((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendTimer]);

  const handleGoogle = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      showToast('Zeenkart account ready!', 'success');
      navigate('/account');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleEmailSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) return setError('Please enter your full name.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirmPassword) return setError('Passwords do not match.');

    setLoading(true);
    try {
      await signupWithEmail(name, email, password);
      showToast('Account created! Verification email sent.', 'success');
      navigate('/account');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');
    if (name.trim().length < 2) return setError('Please enter your full name first.');
    setLoading(true);
    try {
      const result = await sendIndianPhoneOtp(mobileNumber, 'zeenkart-recaptcha-container');
      setConfirmation(result);
      setOtpCode('');
      setResendTimer(30);
      showToast(`OTP sent to +91 ${mobileNumber}`, 'success');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmation) return;
    setError('');
    setLoading(true);
    try {
      await verifyPhoneOtp(confirmation, otpCode, name.trim());
      showToast('Account created & verified!', 'success');
      navigate('/account');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-16">
      <div className="border border-[#E5E7EB] rounded-2xl bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-2.5 mb-2">
          <ZeenkartLogo size="sm" />
          <span className="text-sm font-bold text-[#0F766E] tracking-tight">Join Zeenkart</span>
        </div>
        <h1 className="text-2xl font-bold text-[#1F2937] tracking-tight">Create Account</h1>
        <p className="text-xs sm:text-sm text-[#64748B] mt-1">
          Save addresses, build your wishlist, and track every delivery live.
        </p>

        {error && (
          <div className="mt-5 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-2.5 text-xs text-[#991B1B] leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#E85D4F]" />
            <span>{error}</span>
          </div>
        )}

        {/* Auth Method Toggle */}
        <div className="mt-6 grid grid-cols-2 gap-1.5 p-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl">
          <button
            type="button"
            onClick={() => {
              setAuthTab('email');
              setError('');
            }}
            className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              authTab === 'email'
                ? 'bg-[#0F766E] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#1F2937]'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            Email &amp; Password
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('phone');
              setError('');
            }}
            className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              authTab === 'phone'
                ? 'bg-[#0F766E] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#1F2937]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Mobile OTP
          </button>
        </div>

        {authTab === 'email' ? (
          <form onSubmit={handleEmailSignup} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Riya Verma"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                Confirm Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59] transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
        ) : (
          <div className="mt-5">
            {!confirmation ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Riya Verma"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                    Indian Mobile Number
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3.5 text-sm font-semibold text-[#115E59] bg-[#D1FAE5]/60 border border-r-0 border-[#E5E7EB] rounded-l-lg">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={mobileNumber}
                      onChange={(e) =>
                        setMobileNumber(e.target.value.replace(/\D/g, '').slice(0, 10))
                      }
                      placeholder="9876543210"
                      className="flex-1 px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-r-lg font-mono focus:outline-none focus:bg-white focus:border-[#0F766E]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading || mobileNumber.length !== 10}
                  className="w-full py-3 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59] transition-colors disabled:opacity-50"
                >
                  {loading ? 'Sending OTP...' : 'Send Verification OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="p-3 rounded-lg bg-[#F0FDF9] border border-[#D1FAE5] flex items-center justify-between text-xs">
                  <span className="text-[#115E59]">
                    OTP sent to <strong>+91 {mobileNumber}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmation(null);
                      setOtpCode('');
                    }}
                    className="font-semibold text-[#0F766E] hover:underline"
                  >
                    Change
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit OTP"
                  className="w-full px-4 py-3 text-center text-lg tracking-[0.4em] font-mono bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                />
                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="w-full py-3 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59] disabled:opacity-50"
                >
                  {loading ? 'Verifying...' : 'Verify OTP & Create Account'}
                </button>
                <div className="text-center text-xs text-[#64748B]">
                  {resendTimer > 0 ? (
                    <span>Resend OTP in {resendTimer}s</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSendOtp()}
                      className="font-semibold text-[#0F766E] hover:underline"
                    >
                      Resend OTP
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        )}

        <div id="zeenkart-recaptcha-container" />

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E5E7EB]" />
          <span className="text-xs text-[#64748B]">or</span>
          <div className="h-px flex-1 bg-[#E5E7EB]" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={googleLoading}
          className="w-full py-3 px-4 border border-[#E5E7EB] rounded-lg bg-white hover:bg-[#F8FAFC] text-sm font-semibold text-[#1F2937] flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50"
        >
          <GoogleIcon />
          {googleLoading ? 'Connecting...' : 'Sign up with Google'}
        </button>

        <p className="mt-6 text-center text-xs text-[#64748B]">
          Already have a Zeenkart account?{' '}
          <Link to="/login" className="font-bold text-[#0F766E] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { settings } = useStore();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useDocumentSeo({
    title: `Reset Password — ${settings.storeName}`,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="border border-[#E5E7EB] rounded-2xl bg-white p-6 sm:p-8 shadow-sm">
        <div className="w-11 h-11 rounded-xl bg-[#D1FAE5] flex items-center justify-center mb-4">
          <Mail className="w-5 h-5 text-[#0F766E]" />
        </div>
        <h1 className="text-2xl font-bold text-[#1F2937]">Reset Password</h1>
        <p className="text-sm text-[#64748B] mt-1">
          Enter your email address and we will send a secure password reset link.
        </p>

        {sent ? (
          <div className="mt-6 p-4 rounded-xl bg-[#F0FDF9] border border-[#D1FAE5] text-sm text-[#115E59] space-y-2">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />
              Password reset email sent
            </div>
            <p className="text-xs leading-relaxed">
              Check your inbox for <strong>{email}</strong> and follow the link to create a new
              password.
            </p>
            <Link
              to="/login"
              className="inline-block mt-2 text-xs font-bold text-[#0F766E] underline"
            >
              Return to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
                {error}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59] disabled:opacity-50"
            >
              {loading ? 'Sending link...' : 'Send Reset Link'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
