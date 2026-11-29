import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
  User,
  X,
} from 'lucide-react';
import type { ConfirmationResult } from 'firebase/auth';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import {
  formatAuthError,
  loginWithEmail,
  loginWithGoogle,
  requestPasswordReset,
  sendIndianPhoneOtp,
  signupWithEmail,
  verifyPhoneOtp,
} from '../../services/authService';
import { ASSET_IMAGES, ZEENKART_LANGUAGES, ZEENKART_LOGO_URL } from '../../utils/seedData';

/**
 * Official Zeenkart Brand Logo Component using the uploaded Zeenkart logo image.
 */
export function ZeenkartLogo({
  size = 'md',
  className = '',
}: {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'gradient' | 'plum' | 'white';
  className?: string;
}) {
  const sizeMap = {
    xs: 'h-7 w-7 rounded-lg',
    sm: 'h-9 w-9 rounded-xl',
    md: 'h-11 w-11 rounded-xl',
    lg: 'h-16 w-16 rounded-2xl',
    xl: 'h-28 w-28 sm:h-32 sm:w-32 rounded-3xl',
  };

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden bg-[#032219] shadow-md border border-emerald-400/40 select-none ${sizeMap[size]} ${className}`}
      aria-label="Zeenkart Logo"
    >
      <img
        src={ZEENKART_LOGO_URL}
        alt="Zeenkart — Shop Smart • Live Better"
        className="h-full w-full object-cover scale-[1.12]"
      />
    </div>
  );
}

/**
 * Circular Loader with official Zeenkart logo inside.
 */
export function ZeenkartSpinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-6">
      <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-md border border-emerald-200">
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#10B981] border-r-[#9F2089] animate-spin" />
        <ZeenkartLogo size="xs" />
      </div>
      {label && <span className="text-xs font-medium text-slate-500">{label}</span>}
    </div>
  );
}

const COLLAGE_IMAGES = [
  ASSET_IMAGES.womenFashion,
  ASSET_IMAGES.heroFestive,
  ASSET_IMAGES.menFashion,
  ASSET_IMAGES.footwearBags,
  ASSET_IMAGES.beautySkincare,
  ASSET_IMAGES.homeKitchen,
  ASSET_IMAGES.amoledWatch,
  ASSET_IMAGES.wirelessMic,
  ASSET_IMAGES.ancEarbuds,
];

export function ZeenkartSplashAndModals() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const {
    showSplash,
    setShowSplash,
    onboardingOpen,
    setOnboardingOpen,
    onboardingPrefs,
    updateOnboardingPrefs,
    language,
    setLanguage,
    languageModalOpen,
    setLanguageModalOpen,
    deliveryLocation,
    setDeliveryLocation,
    locationModalOpen,
    setLocationModalOpen,
    authSheetOpen,
    setAuthSheetOpen,
    easyReturnModalOpen,
    setEasyReturnModalOpen,
  } = useStore();

  // Onboarding wizard step: 'permission' -> 'gender' (1/2) -> 'age' (2/2) -> 'language'
  const [step, setStep] = useState<'permission' | 'gender' | 'age' | 'language'>('gender');

  // Location modal inputs
  const [pinInput, setPinInput] = useState(deliveryLocation.pinCode);
  const [cityInput, setCityInput] = useState(deliveryLocation.city);
  const [checkingPin, setCheckingPin] = useState(false);

  // Multi-method Auth bottom sheet states: 'phone' (Mobile OTP) | 'email' (Email & Password)
  const [authMethodTab, setAuthMethodTab] = useState<'phone' | 'email'>('phone');
  const [emailMode, setEmailMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [emailName, setEmailName] = useState('');
  const [emailAddress, setEmailAddress] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [showEmailPassword, setShowEmailPassword] = useState(false);

  // Mobile OTP bottom sheet states
  const [mobileDigits, setMobileDigits] = useState('');
  const [showNumberHint, setShowNumberHint] = useState(false);
  const [otpStep, setOtpStep] = useState<'phone' | 'sent_splash' | 'otp'>('phone');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [otpTimer, setOtpTimer] = useState(59);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    setPinInput(deliveryLocation.pinCode);
    setCityInput(deliveryLocation.city);
  }, [deliveryLocation]);

  useEffect(() => {
    if (otpStep !== 'otp' || otpTimer <= 0) return;
    const t = window.setInterval(() => {
      setOtpTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [otpStep, otpTimer]);

  const handlePinLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pinInput.replace(/\D/g, '').slice(0, 6);
    if (cleanPin.length !== 6) {
      showToast('Please enter a valid 6-digit Indian PIN code', 'error');
      return;
    }
    setCheckingPin(true);
    try {
      const res = await fetch(`/api/pincode/${cleanPin}`);
      const data = await res.json();
      const resolvedCity =
        cityInput.trim() && cityInput.trim() !== deliveryLocation.city
          ? cityInput.trim()
          : data.city || cityInput.trim() || 'Katni';
      setDeliveryLocation({
        pinCode: cleanPin,
        city: resolvedCity,
        stateName: data.state || 'India',
      });
      setLocationModalOpen(false);
    } catch {
      setDeliveryLocation({
        pinCode: cleanPin,
        city: cityInput.trim() || 'Katni',
      });
      setLocationModalOpen(false);
    } finally {
      setCheckingPin(false);
    }
  };

  const handleSendOtp = async (overrideNumber?: string) => {
    const clean = (overrideNumber ?? mobileDigits).replace(/\D/g, '').slice(0, 10);
    if (!/^[6-9]\d{9}$/.test(clean)) {
      setAuthError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    setAuthError('');
    setSendingOtp(true);
    try {
      const result = await sendIndianPhoneOtp(clean, 'zeenkart-sheet-recaptcha');
      setConfirmationResult(result);
      setOtpStep('sent_splash');
      window.setTimeout(() => {
        setOtpStep('otp');
        setOtpTimer(59);
      }, 900);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    const code = otpDigits.join('');
    if (code.length !== 6) {
      setAuthError('Enter the 6-digit OTP code');
      return;
    }
    if (!confirmationResult) {
      setAuthError('Please request a fresh OTP first.');
      return;
    }
    setSendingOtp(true);
    setAuthError('');
    try {
      await verifyPhoneOtp(confirmationResult, code);
      showToast('Signed in to Zeenkart!', 'success');
      setAuthSheetOpen(false);
      setOtpStep('phone');
      setOtpDigits(['', '', '', '', '', '']);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSendingOtp(false);
    }
  };

  const handleGoogleQuickSignIn = async () => {
    setSendingOtp(true);
    setAuthError('');
    try {
      await loginWithGoogle();
      showToast('Signed in with Google!', 'success');
      setAuthSheetOpen(false);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSendingOtp(false);
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const cleanEmail = emailAddress.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setAuthError('Please enter a valid Email ID.');
      return;
    }

    if (emailMode === 'forgot') {
      setSendingOtp(true);
      try {
        await requestPasswordReset(cleanEmail);
        showToast(`Password reset link sent to ${cleanEmail}`, 'success');
        setEmailMode('login');
      } catch (err) {
        setAuthError(formatAuthError(err));
      } finally {
        setSendingOtp(false);
      }
      return;
    }

    if (emailPassword.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    if (emailMode === 'signup' && emailName.trim().length < 2) {
      setAuthError('Please enter your full name.');
      return;
    }

    setSendingOtp(true);
    try {
      if (emailMode === 'login') {
        await loginWithEmail(cleanEmail, emailPassword);
        showToast('Logged in with Email & Password!', 'success');
      } else {
        await signupWithEmail(emailName.trim(), cleanEmail, emailPassword);
        showToast('Account created & logged in!', 'success');
      }
      setAuthSheetOpen(false);
      setEmailPassword('');
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSendingOtp(false);
    }
  };

  return (
    <>
      {/* 1. FULL-SCREEN SPLASH SCREEN WITH OFFICIAL ZEENKART LOGO */}
      {showSplash && (
        <div
          onClick={() => setShowSplash(false)}
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#04140F] text-white transition-opacity duration-500"
        >
          <div className="flex flex-col items-center gap-4 animate-zk-logo px-6">
            <div className="h-44 w-44 sm:h-52 sm:w-52 overflow-hidden rounded-[2rem] bg-black shadow-2xl shadow-emerald-500/25 border-2 border-emerald-400/50">
              <img
                src={ZEENKART_LOGO_URL}
                alt="Zeenkart — Shop Smart • Live Better"
                className="h-full w-full object-cover scale-[1.08]"
              />
            </div>
            <div className="text-center">
              <h1 className="text-3xl font-extrabold tracking-tight text-white">
                Zeen<span className="text-[#4ADE80]">kart</span>
              </h1>
              <p className="mt-1 text-xs font-semibold tracking-widest uppercase text-emerald-300/90">
                Shop Smart • Live Better
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2. MULTI-STEP ONBOARDING WIZARD (Video 0:02 - 0:16) */}
      {onboardingOpen && (
        <div className="fixed inset-0 z-[110] flex flex-col bg-white overflow-y-auto">
          {/* Dynamic 3x3 Product Photo Collage Top Half (Matches Video 0:03 - 0:13) */}
          <div className="relative h-[48vh] min-h-[260px] w-full overflow-hidden bg-slate-900">
            <div className="grid grid-cols-3 gap-1.5 p-1.5 opacity-95">
              {COLLAGE_IMAGES.map((src, idx) => (
                <div key={idx} className="aspect-[3/4] overflow-hidden rounded-lg bg-slate-800">
                  <img
                    src={src}
                    alt="Zeenkart collection"
                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                </div>
              ))}
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30" />
            <button
              type="button"
              onClick={() => {
                updateOnboardingPrefs({ completed: true });
                setOnboardingOpen(false);
              }}
              className="absolute top-4 right-4 rounded-full bg-black/50 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm hover:bg-black/70"
            >
              Close
            </button>
          </div>

          {/* Bottom Sheet Card */}
          <div className="relative -mt-6 flex-1 rounded-t-3xl bg-white px-5 pt-6 pb-8 shadow-2xl max-w-lg mx-auto w-full">
            {step === 'permission' && (
              <div className="space-y-5">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FCE7F3] text-[#9F2089]">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Allow Zeenkart to send order updates & personalized deals?
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Receive instant SMS/WhatsApp dispatch alerts, price drops, and 7-day return notifications.
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-6 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      updateOnboardingPrefs({ permissionsAsked: true });
                      setStep('gender');
                    }}
                    className="text-sm font-bold text-[#9F2089] hover:opacity-80"
                  >
                    Deny
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateOnboardingPrefs({ permissionsAsked: true });
                      setStep('gender');
                    }}
                    className="rounded-lg bg-[#9F2089] px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#7A1668]"
                  >
                    Allow
                  </button>
                </div>
              </div>
            )}

            {step === 'gender' && (
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-400">1/2</span>
                  <button
                    type="button"
                    onClick={() => setStep('permission')}
                    className="text-[11px] font-medium text-slate-400 hover:text-slate-600"
                  >
                    Permissions
                  </button>
                </div>
                <h2 className="mt-1 text-xl font-bold text-slate-900">Select your gender</h2>
                <p className="text-xs text-slate-500">Find best products for you</p>

                <div className="mt-5 grid grid-cols-2 gap-3.5">
                  {(['Female', 'Male'] as const).map((g) => {
                    const active = onboardingPrefs.gender === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => {
                          updateOnboardingPrefs({ gender: g });
                          window.setTimeout(() => setStep('age'), 220);
                        }}
                        className={`flex flex-col items-center rounded-2xl border-2 p-4 transition-all ${
                          active
                            ? 'border-[#9F2089] bg-[#FDF2F8] shadow-sm'
                            : 'border-slate-200 bg-white hover:border-pink-200'
                        }`}
                      >
                        <div className="h-20 w-20 overflow-hidden rounded-full border-2 border-pink-100 bg-slate-100">
                          <img
                            src={g === 'Female' ? ASSET_IMAGES.womenFashion : ASSET_IMAGES.menFashion}
                            alt={g}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <span className="mt-3 text-sm font-bold text-slate-900">{g}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xs text-slate-400">Personalize your Zeenkart feed</span>
                  <button
                    type="button"
                    onClick={() => setStep('age')}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Skip
                  </button>
                </div>
              </div>
            )}

            {step === 'age' && (
              <div>
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep('gender')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> 2/2
                  </button>
                </div>
                <h2 className="mt-1 text-xl font-bold text-slate-900">Select your age</h2>
                <p className="text-xs text-slate-500">Find best products for you</p>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  {(['0-18 years', '19-24 years', '25-40 years', '40+ years'] as const).map((age) => {
                    const active = onboardingPrefs.ageGroup === age;
                    return (
                      <button
                        key={age}
                        type="button"
                        onClick={() => {
                          updateOnboardingPrefs({ ageGroup: age, completed: true });
                          setOnboardingOpen(false);
                          setLanguageModalOpen(true);
                        }}
                        className={`rounded-xl border-2 py-3.5 px-4 text-center text-sm font-semibold transition-all ${
                          active
                            ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-pink-200'
                        }`}
                      >
                        {age}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xs text-slate-400">Step 2 of 2</span>
                  <button
                    type="button"
                    onClick={() => {
                      updateOnboardingPrefs({ completed: true });
                      setOnboardingOpen(false);
                      setLanguageModalOpen(true);
                    }}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Skip
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. CHOOSE LANGUAGE MODAL (Video 0:15 - 0:16 & 1:25) */}
      {languageModalOpen && (
        <div className="fixed inset-0 z-[115] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 shadow-2xl animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setLanguageModalOpen(false)}
                  className="rounded-full p-1 text-slate-600 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
                <h3 className="text-base font-bold text-slate-900">Choose language</h3>
              </div>
              <span className="text-xs font-medium text-[#9F2089]">भाषा चुनें</span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 max-h-[60vh] overflow-y-auto pr-1">
              {ZEENKART_LANGUAGES.map((lang) => {
                const isSelected = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      setLanguage(lang.code);
                      setLanguageModalOpen(false);
                    }}
                    className={`flex items-center justify-between rounded-xl border-2 px-3.5 py-3 text-left transition-all ${
                      isSelected
                        ? 'border-[#9F2089] bg-[#FDF2F8] shadow-xs'
                        : 'border-slate-200 bg-white hover:border-pink-200'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{lang.name}</p>
                      <p className="text-[11px] text-slate-400">{lang.englishName}</p>
                    </div>
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-base font-extrabold"
                      style={{ color: lang.color, backgroundColor: lang.bg }}
                    >
                      {lang.nativeLetter}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
              Disclaimer: All translations are provided for convenience. The English version of Zeenkart terms remains definitive.
            </p>
          </div>
        </div>
      )}

      {/* 4. 7 DAYS EASY RETURN TRUST MODAL (Video 0:19 - 0:21) */}
      {easyReturnModalOpen && (
        <div className="fixed inset-0 z-[115] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">7 Days Easy Return</h3>
              <button
                type="button"
                onClick={() => setEasyReturnModalOpen(false)}
                className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 rounded-2xl bg-[#FDF2F8] p-4 border border-pink-100">
              <div className="flex flex-col items-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#9F2089] shadow-xs">
                  <RefreshCw className="h-6 w-6" />
                </div>
                <p className="mt-2.5 text-xs font-bold text-slate-900">Free and easy returns</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Doorstep pickup in 19,000+ PINs</p>
              </div>
              <div className="flex flex-col items-center text-center border-l border-pink-200/60 pl-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#038D63] shadow-xs">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <p className="mt-2.5 text-xs font-bold text-slate-900">Refund within 24hrs</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Direct to UPI, Bank or Wallet</p>
              </div>
            </div>

            <p className="mt-3 text-center text-xs text-slate-500">
              Please refer to the product page for exact return & exchange eligibility.
            </p>

            <button
              type="button"
              onClick={() => setEasyReturnModalOpen(false)}
              className="mt-4 w-full rounded-xl bg-[#9F2089] py-3 text-sm font-bold text-white shadow-sm hover:bg-[#7A1668]"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      )}

      {/* 5. DELIVERY PINCODE & CITY MODAL ("Delivering to Katni - 483501 >") */}
      {locationModalOpen && (
        <div className="fixed inset-0 z-[115] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-[#9F2089]" />
                <h3 className="text-base font-bold text-slate-900">Select Delivery Location</h3>
              </div>
              <button
                type="button"
                onClick={() => setLocationModalOpen(false)}
                className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handlePinLookup} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Enter 6-Digit Delivery PIN Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="e.g. 483501"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#9F2089] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">City / Town</label>
                <input
                  type="text"
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  placeholder="e.g. Katni"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#9F2089] focus:outline-none"
                />
              </div>

              {/* Quick Popular Indian Cities */}
              <div>
                <p className="text-[11px] font-medium text-slate-400">Quick Select Popular PINs:</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {[
                    { city: 'Katni', pin: '483501' },
                    { city: 'New Delhi', pin: '110001' },
                    { city: 'Mumbai', pin: '400001' },
                    { city: 'Bengaluru', pin: '560001' },
                    { city: 'Jaipur', pin: '302001' },
                    { city: 'Indore', pin: '452001' },
                  ].map((item) => (
                    <button
                      key={item.pin}
                      type="button"
                      onClick={() => {
                        setDeliveryLocation({ city: item.city, pinCode: item.pin });
                        setLocationModalOpen(false);
                      }}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#9F2089] hover:bg-[#FDF2F8]"
                    >
                      {item.city} - {item.pin}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={checkingPin}
                className="w-full rounded-xl bg-[#9F2089] py-3 text-sm font-bold text-white shadow-sm hover:bg-[#7A1668] disabled:opacity-60"
              >
                {checkingPin ? 'Checking Serviceability...' : 'Apply Delivery Location'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 6. MULTI-OPTION LOGIN & SIGNUP BOTTOM SHEET (Mobile OTP + Email & Password + Google) */}
      {authSheetOpen && !user && (
        <div className="fixed inset-0 z-[118] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4">
          <div className="relative w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-5 pb-7 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div id="zeenkart-sheet-recaptcha" />

            <button
              type="button"
              onClick={() => {
                setAuthSheetOpen(false);
                setOtpStep('phone');
                setAuthError('');
              }}
              className="absolute top-4 right-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Brand Header */}
            <div className="flex items-center gap-2.5 pr-8">
              <ZeenkartLogo size="sm" />
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Sign in or Create Zeenkart Account
                </h3>
                <p className="text-xs text-slate-500">
                  Login with Mobile OTP, Email & Password, or Google
                </p>
              </div>
            </div>

            {/* Method Selector Tabs: Mobile OTP vs Email & Password */}
            {otpStep === 'phone' && (
              <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethodTab('phone');
                    setAuthError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-bold transition-all ${
                    authMethodTab === 'phone'
                      ? 'bg-[#9F2089] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Phone className="h-3.5 w-3.5" />
                  Mobile OTP
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethodTab('email');
                    setAuthError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-bold transition-all ${
                    authMethodTab === 'email'
                      ? 'bg-[#9F2089] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  Email & Password
                </button>
              </div>
            )}

            {/* TAB 1: MOBILE NUMBER (+91) OTP */}
            {authMethodTab === 'phone' && otpStep === 'phone' && (
              <div>
                <div className="mt-4">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Country & Phone Number
                  </label>
                  <div className="mt-1.5 flex items-center gap-2 border-b-2 border-[#9F2089] pb-2">
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-700">
                      🇮🇳 +91 <span className="text-slate-300">|</span>
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={mobileDigits}
                      onFocus={() => {
                        if (!mobileDigits) setShowNumberHint(true);
                      }}
                      onChange={(e) =>
                        setMobileDigits(e.target.value.replace(/\D/g, '').slice(0, 10))
                      }
                      placeholder="Enter 10-digit Mobile Number"
                      className="w-full text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Video 0:59 Phone Number Picker Helper Modal */}
                {showNumberHint && (
                  <div className="mt-3 rounded-xl border border-pink-100 bg-[#FDF2F8] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">Continue with</span>
                      <button
                        type="button"
                        onClick={() => setShowNumberHint(false)}
                        className="text-[11px] font-semibold text-slate-400 hover:text-slate-600"
                      >
                        NONE OF THE ABOVE
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileDigits('7581030272');
                        setShowNumberHint(false);
                      }}
                      className="mt-2 flex w-full items-center gap-2.5 rounded-lg bg-white px-3 py-2 text-left shadow-2xs hover:bg-pink-50"
                    >
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#9F2089] text-white">
                        <Phone className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-sm font-bold text-slate-900">075810 30272</span>
                    </button>
                  </div>
                )}

                {authError && (
                  <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700">
                    {authError}
                  </div>
                )}

                <button
                  type="button"
                  disabled={sendingOtp}
                  onClick={() => handleSendOtp()}
                  className="mt-5 w-full rounded-xl bg-[#9F2089] py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#7A1668] disabled:opacity-60"
                >
                  {sendingOtp ? 'Sending OTP...' : 'Continue with Mobile OTP'}
                </button>
              </div>
            )}

            {/* TAB 2: EMAIL ID & PASSWORD (LOGIN / CREATE ACCOUNT / FORGOT PASSWORD) */}
            {authMethodTab === 'email' && otpStep === 'phone' && (
              <form onSubmit={handleEmailAuthSubmit} className="mt-4 space-y-3.5">
                {/* Sub-mode pills: Login vs New Account */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEmailMode('login');
                        setAuthError('');
                      }}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                        emailMode === 'login'
                          ? 'bg-[#FDF2F8] text-[#9F2089] border border-[#9F2089]/30'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Login with Email
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmailMode('signup');
                        setAuthError('');
                      }}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                        emailMode === 'signup'
                          ? 'bg-[#FDF2F8] text-[#9F2089] border border-[#9F2089]/30'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      New User? Register
                    </button>
                  </div>

                  {emailMode !== 'forgot' && (
                    <button
                      type="button"
                      onClick={() => {
                        setEmailMode('forgot');
                        setAuthError('');
                      }}
                      className="text-[11px] font-semibold text-[#9F2089] hover:underline"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>

                {emailMode === 'signup' && (
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={emailName}
                        onChange={(e) => setEmailName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-[#9F2089] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Email ID
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={emailAddress}
                      onChange={(e) => setEmailAddress(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-[#9F2089] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {emailMode !== 'forgot' && (
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showEmailPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={emailPassword}
                        onChange={(e) => setEmailPassword(e.target.value)}
                        placeholder={
                          emailMode === 'signup'
                            ? 'Create password (min 6 chars)'
                            : 'Enter your password'
                        }
                        className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-10 py-2.5 text-sm text-slate-900 focus:border-[#9F2089] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEmailPassword((v) => !v)}
                        aria-label="Toggle password visibility"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      >
                        {showEmailPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {authError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700">
                    {authError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={sendingOtp}
                  className="w-full rounded-xl bg-[#9F2089] py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#7A1668] disabled:opacity-60"
                >
                  {sendingOtp
                    ? 'Please wait...'
                    : emailMode === 'login'
                      ? 'Login with Email & Password'
                      : emailMode === 'signup'
                        ? 'Create Account with Email'
                        : 'Send Password Reset Link'}
                </button>

                {emailMode === 'forgot' && (
                  <button
                    type="button"
                    onClick={() => setEmailMode('login')}
                    className="w-full text-center text-xs font-bold text-[#9F2089] hover:underline"
                  >
                    ← Back to Email Login
                  </button>
                )}
              </form>
            )}

            {/* Common Google Sign-In & Terms Footer when not in OTP verification step */}
            {otpStep === 'phone' && (
              <div>
                <div className="my-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-[11px] font-medium text-slate-400">OR INSTANT LOGIN</span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>

                <button
                  type="button"
                  disabled={sendingOtp}
                  onClick={handleGoogleQuickSignIn}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Sparkles className="h-4 w-4 text-[#9F2089]" />
                  Continue with Google Account
                </button>

                <p className="mt-4 text-center text-[11px] text-slate-400">
                  By continuing, you agree to Zeenkart’s{' '}
                  <a
                    href="/terms"
                    onClick={() => setAuthSheetOpen(false)}
                    className="font-semibold text-[#9F2089] hover:underline"
                  >
                    Terms &amp; Conditions
                  </a>{' '}
                  and{' '}
                  <a
                    href="/policy/privacy"
                    onClick={() => setAuthSheetOpen(false)}
                    className="font-semibold text-[#9F2089] hover:underline"
                  >
                    Privacy Policy
                  </a>
                </p>
              </div>
            )}

            {/* Video 1:01 "OTP sent!" green checkmark state */}
            {otpStep === 'sent_splash' && (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-[#038D63]">
                  <CheckCircle2 className="h-10 w-10" />
                </div>
                <h4 className="mt-3 text-lg font-bold text-slate-900">OTP sent!</h4>
                <p className="mt-1 text-xs text-slate-500">Sent to +91 {mobileDigits}</p>
              </div>
            )}

            {/* Video 1:02 - 1:04 6-box OTP entry state */}
            {otpStep === 'otp' && (
              <div className="mt-4">
                <div className="flex items-center justify-between pr-8">
                  <h3 className="text-base font-bold text-slate-900">
                    Enter OTP sent to {mobileDigits}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setOtpStep('phone')}
                    className="text-xs font-bold text-[#9F2089]"
                  >
                    CHANGE NUMBER
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-6 gap-2">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      id={`zk-otp-box-${idx}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(-1);
                        const next = [...otpDigits];
                        next[idx] = val;
                        setOtpDigits(next);
                        if (val && idx < 5) {
                          document.getElementById(`zk-otp-box-${idx + 1}`)?.focus();
                        }
                      }}
                      className="h-12 w-full rounded-lg border-b-2 border-slate-300 bg-slate-50 text-center text-lg font-bold text-slate-900 focus:border-[#9F2089] focus:bg-white focus:outline-none"
                    />
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span>
                    {otpTimer > 0 ? `Resend OTP in ${otpTimer}s` : 'Did not receive code?'}
                  </span>
                  {otpTimer === 0 && (
                    <button
                      type="button"
                      onClick={() => handleSendOtp()}
                      className="font-bold text-[#9F2089]"
                    >
                      Resend OTP
                    </button>
                  )}
                </div>

                {authError && (
                  <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700">
                    {authError}
                  </div>
                )}

                <button
                  type="button"
                  disabled={sendingOtp}
                  onClick={handleVerifyOtp}
                  className="mt-5 w-full rounded-xl bg-[#9F2089] py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#7A1668] disabled:opacity-60"
                >
                  {sendingOtp ? 'Verifying...' : 'Verify'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
