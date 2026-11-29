import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  ChevronRight,
  Copy,
  FileText,
  Globe,
  Headphones,
  Heart,
  LogOut,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Share2,
  Shield,
  ShoppingCart,
  Sparkles,
  Star,
  Store,
  Trash2,
  User as UserIcon,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { ZeenkartLogo } from '../components/storefront/ZeenkartSplashAndOnboarding';
import { SafeImage } from '../components/ui/CommonUI';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { logoutUser, updateCustomerProfile } from '../services/authService';
import type { Address } from '../types';
import { formatCurrency, generateId } from '../utils/format';

type AccountSubView =
  | 'menu'
  | 'edit_profile'
  | 'shared_products'
  | 'followed_shops'
  | 'settings_view'
  | 'addresses'
  | 'creator_hub';

type EditProfileTab = 'primary' | 'other_info' | 'settings';

export function AccountPage() {
  const { user, profile, isAdmin } = useAuth();
  const {
    products,
    wishlistIds,
    cartCount,
    setCartDrawerOpen,
    settings,
    language,
    setLanguageModalOpen,
    t,
    deliveryLocation,
    setLocationModalOpen,
    setAuthSheetOpen,
    userExtras,
    updateUserExtras,
    toggleFollowShop,
    replayOnboarding,
  } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [subView, setSubView] = useState<AccountSubView>('menu');
  const [profileTab, setProfileTab] = useState<EditProfileTab>('primary');
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [referModalOpen, setReferModalOpen] = useState(false);

  // Edit Profile fields (Primary + Other Info matching Video 1:17 - 1:19)
  const [fullName, setFullName] = useState(profile?.name || user?.displayName || 'Zeenkart Shopper');
  const [phoneNumber, setPhoneNumber] = useState(
    profile?.phone || user?.phoneNumber || '+91 75810 30272'
  );
  const [emailInput, setEmailInput] = useState(user?.email || '');
  const [pinCodeInput, setPinCodeInput] = useState(deliveryLocation.pinCode || '483501');
  const [cityInput, setCityInput] = useState(deliveryLocation.city || 'Katni');
  const [stateInput, setStateInput] = useState(deliveryLocation.stateName || 'Madhya Pradesh');

  // Other Info tab fields (Video 1:18 - 1:19)
  const [dob, setDob] = useState(userExtras.dob || '1999-08-15');
  const [gender, setGender] = useState(userExtras.gender || 'Male');
  const [maritalStatus, setMaritalStatus] = useState(userExtras.maritalStatus || 'Single');
  const [numberOfKids, setNumberOfKids] = useState(userExtras.numberOfKids || '0');
  const [education, setEducation] = useState(userExtras.education || 'Graduation / B.Tech');
  const [monthlyIncome, setMonthlyIncome] = useState(
    userExtras.monthlyIncome || '₹25,000 - ₹50,000'
  );
  const [workplace, setWorkplace] = useState(userExtras.workplace || 'Zeenkart Creator Studio');
  const [savingProfile, setSavingProfile] = useState(false);

  // Address form
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    line1: '',
    landmark: '',
    city: deliveryLocation.city,
    state: 'Madhya Pradesh',
    pinCode: deliveryLocation.pinCode,
    country: 'India',
  });

  useDocumentSeo({
    title: 'Account & Profile — Zeenkart',
    description: 'Manage your Zeenkart profile, payments, bank & UPI details, language, shared products, and settings.',
  });

  useEffect(() => {
    if (profile) {
      setFullName(profile.name || user?.displayName || 'Zeenkart Shopper');
      setPhoneNumber(profile.phone || user?.phoneNumber || '+91 75810 30272');
    }
    if (user?.email) {
      setEmailInput(user.email);
    }
  }, [profile, user]);

  const sharedProductsList = useMemo(() => {
    const matched = products.filter((p) => userExtras.sharedProductIds.includes(p.id));
    return matched.length > 0 ? matched : products.slice(0, 4);
  }, [products, userExtras.sharedProductIds]);

  const handleSaveProfileInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      updateUserExtras({
        dob,
        gender,
        maritalStatus,
        numberOfKids,
        education,
        monthlyIncome,
        workplace,
      });
      if (user) {
        await updateCustomerProfile(user.uid, {
          name: fullName,
          phone: phoneNumber,
        });
      }
      showToast('Profile information saved!', 'success');
      setSubView('menu');
    } catch {
      showToast('Profile preferences saved locally.', 'success');
      setSubView('menu');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthSheetOpen(true);
      return;
    }
    const current = profile?.addresses || [];
    const next: Address = {
      id: generateId('addr'),
      ...addrForm,
      isDefault: current.length === 0,
    };
    try {
      await updateCustomerProfile(user.uid, { addresses: [...current, next] });
      setShowAddAddress(false);
      showToast('Delivery address saved!', 'success');
    } catch {
      showToast('Could not save address right now.', 'error');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!user) return;
    const next = (profile?.addresses || []).filter((a) => a.id !== id);
    await updateCustomerProfile(user.uid, { addresses: next });
    showToast('Address removed', 'info');
  };

  const handleLogout = async () => {
    if (user) {
      await logoutUser();
    }
    showToast('Logged out of Zeenkart', 'info');
    navigate('/');
  };

  // ---------------- SUB-VIEW 1: EDIT PROFILE INFORMATION (Video 1:17 - 1:19) ----------------
  if (subView === 'edit_profile') {
    return (
      <div className="bg-white min-h-screen pb-14">
        <div className="border-b border-slate-200 px-3 sm:px-6 h-12 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSubView('menu')}
            className="p-1.5 -ml-1 text-slate-700 hover:bg-slate-100 rounded-full"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-slate-900">
            EDIT PROFILE INFORMATION
          </h1>
        </div>

        {/* 3 Tabs: Primary | Other Info | Settings (Video 1:17) */}
        <div className="border-b border-slate-200 bg-white">
          <div className="max-w-xl mx-auto grid grid-cols-3 text-center">
            {(
              [
                { id: 'primary', label: 'Primary' },
                { id: 'other_info', label: 'Other Info' },
                { id: 'settings', label: 'Settings' },
              ] as const
            ).map((tabItem) => (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => setProfileTab(tabItem.id)}
                className={`py-3 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
                  profileTab === tabItem.id
                    ? 'border-[#9F2089] text-[#9F2089]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {tabItem.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSaveProfileInfo} className="max-w-xl mx-auto p-4 sm:p-6 space-y-5">
          {profileTab === 'primary' && (
            <>
              {/* Avatar Picture Header */}
              <div className="flex flex-col items-center py-2">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#E0F2FE] text-2xl font-extrabold text-[#0284C7] border-2 border-white shadow-md">
                  {fullName.charAt(0).toUpperCase()}
                </div>
                <button
                  type="button"
                  onClick={() => showToast('Profile avatar synced with your account', 'info')}
                  className="mt-2 text-xs font-extrabold uppercase text-[#9F2089] hover:underline"
                >
                  ADD PICTURE
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1 w-full border-b border-slate-300 pb-2 text-sm font-semibold text-slate-900 focus:border-[#9F2089] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="mt-1 w-full border-b border-slate-300 pb-2 text-sm font-semibold text-slate-600 focus:border-[#9F2089] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400">
                    Email ID *
                  </label>
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="shopper@zeenkart.in"
                    className="mt-1 w-full border-b border-slate-300 pb-2 text-sm font-semibold text-slate-900 focus:border-[#9F2089] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400">Gender *</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="mt-1 w-full border-b border-slate-300 pb-2 text-sm font-semibold text-slate-900 focus:border-[#9F2089] focus:outline-none bg-transparent"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400">
                    Pincode *
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={pinCodeInput}
                    onChange={(e) => setPinCodeInput(e.target.value.replace(/\D/g, ''))}
                    className="mt-1 w-full border-b border-slate-300 pb-2 text-sm font-semibold text-slate-900 focus:border-[#9F2089] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400">City *</label>
                    <input
                      type="text"
                      value={cityInput}
                      onChange={(e) => setCityInput(e.target.value)}
                      className="mt-1 w-full border-b border-slate-300 pb-2 text-sm font-semibold text-slate-900 focus:border-[#9F2089] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400">
                      State *
                    </label>
                    <input
                      type="text"
                      value={stateInput}
                      onChange={(e) => setStateInput(e.target.value)}
                      className="mt-1 w-full border-b border-slate-300 pb-2 text-sm font-semibold text-slate-900 focus:border-[#9F2089] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {profileTab === 'other_info' && (
            /* Exact fields from Video 1:18 - 1:19 */
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="mt-1 w-full border-b border-slate-300 pb-2 text-sm font-semibold text-slate-900 focus:border-[#9F2089] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400">
                  Marital Status
                </label>
                <select
                  value={maritalStatus}
                  onChange={(e) => setMaritalStatus(e.target.value)}
                  className="mt-1 w-full border-b border-slate-300 pb-2 text-sm font-semibold text-slate-900 bg-transparent focus:border-[#9F2089] focus:outline-none"
                >
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400">
                  Number of Kids
                </label>
                <select
                  value={numberOfKids}
                  onChange={(e) => setNumberOfKids(e.target.value)}
                  className="mt-1 w-full border-b border-slate-300 pb-2 text-sm font-semibold text-slate-900 bg-transparent focus:border-[#9F2089] focus:outline-none"
                >
                  <option value="0">0</option>
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3+">3+</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400">Education</label>
                <input
                  type="text"
                  value={education}
                  onChange={(e) => setEducation(e.target.value)}
                  placeholder="High School / Graduation / Post Graduation"
                  className="mt-1 w-full border-b border-slate-300 pb-2 text-sm font-semibold text-slate-900 focus:border-[#9F2089] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400">
                  Monthly Income
                </label>
                <select
                  value={monthlyIncome}
                  onChange={(e) => setMonthlyIncome(e.target.value)}
                  className="mt-1 w-full border-b border-slate-300 pb-2 text-sm font-semibold text-slate-900 bg-transparent focus:border-[#9F2089] focus:outline-none"
                >
                  <option value="Below ₹25,000">Below ₹25,000</option>
                  <option value="₹25,000 - ₹50,000">₹25,000 - ₹50,000</option>
                  <option value="₹50,000 - ₹1,00,000">₹50,000 - ₹1,00,000</option>
                  <option value="Above ₹1,00,000">Above ₹1,00,000</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400">Workplace</label>
                <input
                  type="text"
                  value={workplace}
                  onChange={(e) => setWorkplace(e.target.value)}
                  placeholder="Company / Business Name"
                  className="mt-1 w-full border-b border-slate-300 pb-2 text-sm font-semibold text-slate-900 focus:border-[#9F2089] focus:outline-none"
                />
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  onClick={() => showToast('Education field ready to edit above', 'info')}
                  className="block text-xs font-extrabold text-[#9F2089] hover:underline"
                >
                  + Add Education
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Workplace field ready to edit above', 'info')}
                  className="block text-xs font-extrabold text-[#9F2089] hover:underline"
                >
                  + Add a Workplace
                </button>
              </div>
            </div>
          )}

          {profileTab === 'settings' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Include text as image while sharing
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Automatically attach product details card when sharing on WhatsApp
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={userExtras.shareTextAsImage}
                  onChange={(e) =>
                    updateUserExtras({ shareTextAsImage: e.target.checked })
                  }
                  className="h-5 w-5 accent-[#9F2089]"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full rounded-xl bg-[#9F2089] py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#7A1668] disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save'}
          </button>
        </form>
      </div>
    );
  }

  // ---------------- SUB-VIEW 2: SHARED PRODUCTS (Video 1:26) ----------------
  if (subView === 'shared_products') {
    return (
      <div className="bg-[#F4F5F7] min-h-screen pb-12">
        <div className="bg-white border-b border-slate-200 px-3 sm:px-6 h-12 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSubView('menu')}
            className="p-1.5 -ml-1 text-slate-700 hover:bg-slate-100 rounded-full"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-slate-900">
            SHARED PRODUCTS ({sharedProductsList.length})
          </h1>
        </div>
        <div className="max-w-4xl mx-auto p-3 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {sharedProductsList.map((p) => (
            <div
              key={p.id}
              className="rounded-xl bg-white border border-slate-200 p-3 flex items-center gap-3.5"
            >
              <SafeImage
                src={p.images[0]}
                alt={p.name}
                optimizeWidth={140}
                className="w-16 h-16 rounded-lg object-cover border border-slate-100 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <Link
                  to={`/product/${p.slug}`}
                  className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-1 hover:text-[#9F2089]"
                >
                  {p.name}
                </Link>
                <p className="text-sm font-extrabold text-[#9F2089] mt-0.5">
                  {formatCurrency(p.salePrice, settings.currencySymbol)}
                </p>
                <p className="text-[11px] text-slate-400">Shared via WhatsApp / Link</p>
              </div>
              <Link
                to={`/product/${p.slug}`}
                className="rounded-lg bg-[#FDF2F8] px-3 py-1.5 text-xs font-bold text-[#9F2089]"
              >
                View
              </Link>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- SUB-VIEW 3: FOLLOWED SHOPS (Video 1:27) ----------------
  if (subView === 'followed_shops') {
    const shops = [
      {
        name: 'Zeen Ethnic Official',
        rating: '4.4★',
        followers: '18.4K Followers',
        productsCount: '140+ Kurtis & Sarees',
        categoryLink: '/shop?category=cat_women_clothing',
      },
      {
        name: 'Aarav Loom Studio',
        rating: '4.5★',
        followers: '9.2K Followers',
        productsCount: '85+ Men Linen & Footwear',
        categoryLink: '/shop?category=cat_men_clothing',
      },
      {
        name: 'SoundPro Studio Mall',
        rating: '4.8★',
        followers: '24.1K Followers',
        productsCount: '42+ Wireless Mics & Audio',
        categoryLink: '/shop?category=cat_wireless_mics',
      },
      {
        name: 'Kashi Home & Living',
        rating: '4.6★',
        followers: '11.8K Followers',
        productsCount: '95+ Ceramic & Kitchen',
        categoryLink: '/shop?category=cat_home_kitchen',
      },
    ];

    return (
      <div className="bg-[#F4F5F7] min-h-screen pb-12">
        <div className="bg-white border-b border-slate-200 px-3 sm:px-6 h-12 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSubView('menu')}
            className="p-1.5 -ml-1 text-slate-700 hover:bg-slate-100 rounded-full"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-slate-900">
            FOLLOWED SHOPS
          </h1>
        </div>
        <div className="max-w-3xl mx-auto p-3 sm:p-6 space-y-3">
          {shops.map((shop) => {
            const isFollowing = userExtras.followedShops.includes(shop.name);
            return (
              <div
                key={shop.name}
                className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F8] text-[#9F2089] font-extrabold">
                    <Store className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{shop.name}</h3>
                      <span className="rounded bg-[#038D63] px-1.5 py-0.2 text-[10px] font-bold text-white">
                        {shop.rating}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {shop.followers} · {shop.productsCount}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFollowShop(shop.name)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold border ${
                      isFollowing
                        ? 'border-slate-300 text-slate-700 bg-slate-50'
                        : 'border-[#9F2089] bg-[#9F2089] text-white'
                    }`}
                  >
                    {isFollowing ? 'Following' : 'Follow'}
                  </button>
                  <Link
                    to={shop.categoryLink}
                    className="rounded-lg bg-[#FDF2F8] px-3 py-1.5 text-xs font-bold text-[#9F2089]"
                  >
                    Visit
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ---------------- SUB-VIEW 4: SETTINGS SCREEN (Video 1:30 - 1:31) ----------------
  if (subView === 'settings_view') {
    return (
      <div className="bg-[#F4F5F7] min-h-screen pb-12">
        <div className="bg-white border-b border-slate-200 px-3 sm:px-6 h-12 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSubView('menu')}
            className="p-1.5 -ml-1 text-slate-700 hover:bg-slate-100 rounded-full"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-slate-900">
            SETTINGS
          </h1>
        </div>

        <div className="max-w-2xl mx-auto mt-3 bg-white border-y sm:border sm:rounded-2xl border-slate-200 divide-y divide-slate-100">
          <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Include text as image while sharing
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Include price and specification sticker when sharing product photos
              </p>
            </div>
            <input
              type="checkbox"
              checked={userExtras.shareTextAsImage}
              onChange={(e) => updateUserExtras({ shareTextAsImage: e.target.checked })}
              className="h-5 w-5 accent-[#9F2089]"
            />
          </label>

          <div className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">Splash & Onboarding Wizard</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Replay the Zeenkart splash animation, gender, age & language onboarding
              </p>
            </div>
            <button
              type="button"
              onClick={replayOnboarding}
              className="rounded-lg bg-[#FDF2F8] px-3 py-1.5 text-xs font-bold text-[#9F2089]"
            >
              Replay Now
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- SUB-VIEW 5: SAVED ADDRESSES ----------------
  if (subView === 'addresses') {
    return (
      <div className="bg-[#F4F5F7] min-h-screen pb-12">
        <div className="bg-white border-b border-slate-200 px-3 sm:px-6 h-12 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSubView('menu')}
              className="p-1.5 -ml-1 text-slate-700 hover:bg-slate-100 rounded-full"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-slate-900">
              SAVED DELIVERY ADDRESSES
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowAddAddress((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#9F2089] px-3 py-1.5 text-xs font-bold text-white"
          >
            <Plus className="w-3.5 h-3.5" /> Add New
          </button>
        </div>

        <div className="max-w-3xl mx-auto p-3 sm:p-6 space-y-4">
          {showAddAddress && (
            <form
              onSubmit={handleAddAddress}
              className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Recipient Full Name"
                  value={addrForm.fullName}
                  onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  type="tel"
                  required
                  placeholder="10-Digit Mobile Number"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <input
                type="text"
                required
                placeholder="House No., Building, Street, Area"
                value={addrForm.line1}
                onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  placeholder="City"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="State"
                  value={addrForm.state}
                  onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  maxLength={6}
                  placeholder="PIN Code"
                  value={addrForm.pinCode}
                  onChange={(e) =>
                    setAddrForm({ ...addrForm, pinCode: e.target.value.replace(/\D/g, '') })
                  }
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#9F2089] py-2.5 text-xs font-bold text-white"
              >
                Save Delivery Address
              </button>
            </form>
          )}

          {(profile?.addresses || []).length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center">
              <MapPin className="w-8 h-8 text-[#9F2089] mx-auto" />
              <p className="mt-2 text-sm font-bold text-slate-900">No saved addresses yet</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Current Delivery PIN: {deliveryLocation.city} - {deliveryLocation.pinCode}
              </p>
            </div>
          ) : (
            (profile?.addresses || []).map((addr) => (
              <div
                key={addr.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 flex items-start justify-between"
              >
                <div>
                  <span className="rounded bg-[#FDF2F8] px-2 py-0.5 text-[10px] font-bold text-[#9F2089]">
                    {addr.label}
                  </span>
                  <p className="mt-1 text-sm font-bold text-slate-900">{addr.fullName}</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {addr.line1}, {addr.city}, {addr.state} - {addr.pinCode}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 font-mono">{addr.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAddress(addr.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // ---------------- MAIN ACCOUNT MENU SCREEN (Video 1:12 - 1:35) ----------------
  const displayName = user
    ? profile?.name || user.displayName || 'Zeenkart Shopper'
    : 'Hello, Zeenkart Shopper';

  return (
    <div className="bg-[#F4F5F7] min-h-screen pb-14">
      {/* Top Header: ACCOUNT + Search + Cart Badge (Video 1:12) */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-6 lg:px-8 h-12 flex items-center justify-between">
        <h1 className="text-sm sm:text-base font-extrabold tracking-wide uppercase text-slate-900">
          {t('ACCOUNT', 'मेरा अकाउंट')}
        </h1>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            aria-label="Search"
            className="p-1.5 text-slate-700 hover:text-[#9F2089]"
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label="Cart"
            className="relative p-1.5 text-slate-700 hover:text-[#9F2089]"
          >
            <ShoppingCart className="w-5 h-5 text-[#9F2089]" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-[#9F2089] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto space-y-2.5 pt-2.5">
        {/* 1. "Go to Supplier Hub" Banner with Magenta Proceed Button (Video 1:12) */}
        <div className="bg-white border-y sm:border sm:rounded-2xl border-slate-200 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#230820] text-amber-300">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900">
                {isAdmin ? 'Go to Admin & Supplier Hub' : 'Go to Supplier Hub'}
              </p>
              <p className="text-[11px] text-slate-500">
                {isAdmin
                  ? 'Manage products, orders, banners & inventory'
                  : 'Sell directly to millions of Bharat shoppers at 0% commission'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (isAdmin) {
                navigate('/admin');
              } else {
                showToast(
                  'Supplier Hub ready! Sign in with an Admin account to manage catalog & orders.',
                  'info'
                );
              }
            }}
            className="shrink-0 rounded-lg bg-[#9F2089] px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#7A1668]"
          >
            Proceed
          </button>
        </div>

        {/* 2. User Profile Row + Help Centre & Refer & Earn Dual Cards (Video 1:12 - 1:15) */}
        <div className="bg-white border-y sm:border sm:rounded-2xl border-slate-200 p-4 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSubView('edit_profile')}
              className="flex flex-1 items-center gap-3.5 text-left"
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#E0F2FE] text-xl font-extrabold text-[#0284C7] border border-sky-200">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-extrabold text-slate-900 truncate">{displayName}</h2>
                <p className="text-xs text-slate-500 truncate">
                  {user
                    ? user.phoneNumber || user.email || 'Tap to edit profile information'
                    : 'Login with Mobile OTP, Email & Password, or Google'}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
            </button>

            {!user && (
              <button
                type="button"
                onClick={() => setAuthSheetOpen(true)}
                className="shrink-0 rounded-xl bg-[#9F2089] px-3.5 py-2 text-xs font-bold text-white"
              >
                Login / Sign Up
              </button>
            )}
          </div>

          {/* 2 Quick Cards: Help Centre | Refer & Earn (Video 1:12) */}
          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/policy/help"
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3 hover:border-[#9F2089] hover:bg-[#FDF2F8]/50 transition-colors"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FDF2F8] text-[#9F2089]">
                <Headphones className="w-4 h-4" />
              </div>
              <span className="text-xs sm:text-sm font-bold text-slate-900">
                {t('Help Centre', 'हेल्प सेंटर')}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setReferModalOpen(true)}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-left hover:border-[#9F2089] hover:bg-[#FDF2F8]/50 transition-colors"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FDF2F8] text-[#9F2089]">
                <Users className="w-4 h-4" />
              </div>
              <span className="text-xs sm:text-sm font-bold text-slate-900">
                {t('Refer & Earn', 'रेफर और कमाएं')}
              </span>
            </button>
          </div>
        </div>

        {/* 3. MY PAYMENTS SECTION (Video 1:21 - 1:24) */}
        <div className="bg-white border-y sm:border sm:rounded-2xl border-slate-200 overflow-hidden">
          <div className="px-4 pt-3.5 pb-1.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              {t('My Payments', 'मेरे पेमेंट्स')}
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            <Link
              to="/wallet"
              className="flex items-center justify-between px-4 py-3.5 hover:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                <Wallet className="w-5 h-5 text-[#9F2089]" />
                <span className="text-sm font-medium text-slate-800">
                  {t('Zeenkart Balance', 'ज़ीनकार्ट बैलेंस')}
                </span>
              </div>
              <span className="text-xs font-extrabold text-[#038D63] bg-emerald-50 px-2.5 py-1 rounded-full">
                ₹0
              </span>
            </Link>

            <Link
              to="/wallet"
              className="flex items-center justify-between px-4 py-3.5 hover:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                <Building2 className="w-5 h-5 text-slate-500" />
                <span className="text-sm font-medium text-slate-800">
                  {t('Bank & UPI Details', 'बैंक और UPI विवरण')}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {userExtras.upiVerified && (
                  <span className="text-[11px] font-bold text-[#038D63]">✓ UPI Verified</span>
                )}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </Link>

            <Link
              to="/wallet"
              className="flex items-center justify-between px-4 py-3.5 hover:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                <RotateCcw className="w-5 h-5 text-slate-500" />
                <span className="text-sm font-medium text-slate-800">
                  {t('Payment & Refund', 'पेमेंट और रिफंड')}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </Link>
          </div>
        </div>

        {/* 4. MY ACTIVITY SECTION (Video 1:24 - 1:27) */}
        <div className="bg-white border-y sm:border sm:rounded-2xl border-slate-200 overflow-hidden">
          <div className="px-4 pt-3.5 pb-1.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              {t('My Activity', 'मेरी गतिविधि')}
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            <button
              type="button"
              onClick={() => setLanguageModalOpen(true)}
              className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-slate-50 text-left"
            >
              <div className="flex items-center gap-3">
                <Globe className="w-5 h-5 text-[#9F2089]" />
                <span className="text-sm font-medium text-slate-800">
                  {t('Change Language', 'भाषा बदलें')}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-[#9F2089] uppercase">{language}</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>

            <Link
              to="/wishlist"
              className="flex items-center justify-between px-4 py-3.5 hover:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                <Heart className="w-5 h-5 text-rose-500" />
                <span className="text-sm font-medium text-slate-800">
                  {t('Wishlisted Products', 'विशलिस्ट प्रोडक्ट्स')}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {wishlistIds.length > 0 && (
                  <span className="text-xs font-bold text-slate-500">{wishlistIds.length}</span>
                )}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setSubView('shared_products')}
              className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-slate-50 text-left"
            >
              <div className="flex items-center gap-3">
                <Share2 className="w-5 h-5 text-slate-500" />
                <span className="text-sm font-medium text-slate-800">
                  {t('Shared Products', 'शेयर किए गए प्रोडक्ट्स')}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => setSubView('followed_shops')}
              className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-slate-50 text-left"
            >
              <div className="flex items-center gap-3">
                <Store className="w-5 h-5 text-slate-500" />
                <span className="text-sm font-medium text-slate-800">
                  {t('Followed Shops', 'फॉलो की गई दुकानें')}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => setSubView('addresses')}
              className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-slate-50 text-left"
            >
              <div className="flex items-center gap-3">
                <MapPin className="w-5 h-5 text-slate-500" />
                <span className="text-sm font-medium text-slate-800">
                  {t('Saved Delivery Addresses', 'डिलीवरी पते')}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>

        {/* 5. OTHERS SECTION (Video 1:28 - 1:35) */}
        <div className="bg-white border-y sm:border sm:rounded-2xl border-slate-200 overflow-hidden">
          <div className="px-4 pt-3.5 pb-1.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              {t('Others', 'अन्य')}
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            <button
              type="button"
              onClick={() =>
                showToast(
                  'Zeenkart Creator Program: Share products & earn up to 15% commission on every order!',
                  'success'
                )
              }
              className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-slate-50 text-left"
            >
              <div className="flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-[#9F2089]" />
                <span className="text-sm font-medium text-slate-800">
                  {t('Become a Creator', 'क्रिएटर बनें')}
                </span>
              </div>
              <span className="rounded bg-[#FDF2F8] px-2 py-0.5 text-[10px] font-bold text-[#9F2089]">
                NEW
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSubView('settings_view')}
              className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-slate-50 text-left"
            >
              <div className="flex items-center gap-3">
                <Settings className="w-5 h-5 text-slate-500" />
                <span className="text-sm font-medium text-slate-800">
                  {t('Settings', 'सेटिंग्स')}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => setRateModalOpen(true)}
              className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-slate-50 text-left"
            >
              <div className="flex items-center gap-3">
                <Star className="w-5 h-5 text-amber-500" />
                <span className="text-sm font-medium text-slate-800">
                  {t('Rate Zeenkart', 'ज़ीनकार्ट को रेट करें')}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>

            <Link
              to="/terms"
              className="flex items-center justify-between px-4 py-3.5 hover:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-[#0F766E]" />
                <span className="text-sm font-medium text-slate-800">
                  {t('Terms & Conditions', 'नियम एवं शर्तें (Terms & Conditions)')}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </Link>

            <Link
              to="/policy/returns"
              className="flex items-center justify-between px-4 py-3.5 hover:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-slate-500" />
                <span className="text-sm font-medium text-slate-800">
                  {t('Legal, Return & Privacy Policies', 'कानूनी और रिटर्न नीतियां')}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-rose-50 text-left"
            >
              <div className="flex items-center gap-3">
                <LogOut className="w-5 h-5 text-rose-600" />
                <span className="text-sm font-bold text-rose-600">
                  {t('Logout', 'लॉगआउट')}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-rose-400" />
            </button>
          </div>
        </div>

        {/* 6. "Made with love for Bharat" Illustrated Footer Card (Video 1:21 & 1:35) */}
        <div className="pt-4 pb-8 px-4 text-center">
          <div className="mx-auto max-w-md rounded-2xl bg-gradient-to-b from-white to-[#FDF2F8] border border-pink-100 p-5 shadow-2xs">
            <div className="flex justify-center mb-2">
              <ZeenkartLogo size="sm" variant="gradient" />
            </div>
            <p className="text-xs font-extrabold text-slate-700 flex items-center justify-center gap-1.5">
              Made with <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500 inline" /> for
              Bharat 🇮🇳
            </p>
            <p className="mt-1 text-[11px] text-slate-400 font-mono">
              Zeenkart App Version: 30.1 (883)
            </p>
          </div>
        </div>
      </div>

      {/* Rate Zeenkart Modal */}
      {rateModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setRateModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <ZeenkartLogo size="md" className="mx-auto" />
            <h3 className="mt-3 text-base font-bold text-slate-900">Enjoying Zeenkart?</h3>
            <p className="mt-1 text-xs text-slate-500">
              Tap a star to rate your shopping experience on Zeenkart
            </p>
            <div className="mt-4 flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => updateUserExtras({ appRating: s })}
                  className="p-1 hover:scale-110 transition-transform"
                >
                  <Star
                    className={`w-8 h-8 ${
                      s <= (userExtras.appRating || 5)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setRateModalOpen(false);
                showToast('Thank you for rating Zeenkart 5 Stars!', 'success');
              }}
              className="mt-5 w-full rounded-xl bg-[#9F2089] py-2.5 text-xs font-bold text-white"
            >
              Submit Rating
            </button>
          </div>
        </div>
      )}

      {/* Refer & Earn Modal */}
      {referModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setReferModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Refer & Earn ₹150</h3>
              <button
                type="button"
                onClick={() => setReferModalOpen(false)}
                className="p-1 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-3 text-xs text-slate-600 leading-relaxed">
              Invite your friends to Zeenkart! They get flat ₹150 off on their first order with code{' '}
              <strong className="text-[#9F2089]">WELCOME150</strong>, and you earn instant Zeenkart
              Balance cashback.
            </p>
            <div className="mt-4 flex items-center justify-between rounded-xl border border-dashed border-[#9F2089] bg-[#FDF2F8] px-3.5 py-2.5">
              <span className="font-mono text-sm font-extrabold text-[#9F2089]">ZEENKART150</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText('ZEENKART150').catch(() => {});
                  showToast('Referral code ZEENKART150 copied!', 'success');
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#9F2089]"
              >
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
