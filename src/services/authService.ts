import {
  createUserWithEmailAndPassword,
  RecaptchaVerifier,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  updateProfile,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase/config';
import type { Address, UserProfile } from '../types';

declare global {
  interface Window {
    zeenkartRecaptchaVerifier?: RecaptchaVerifier | null;
  }
}

export async function ensureUserProfile(user: User, fallbackName?: string): Promise<UserProfile> {
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const profile: UserProfile = {
      uid: user.uid,
      name: (
        fallbackName ||
        user.displayName ||
        user.email?.split('@')[0] ||
        (user.phoneNumber ? `Shopper ${user.phoneNumber.slice(-4)}` : 'Zeenkart Shopper')
      ).slice(0, 120),
      email: (user.email || '').slice(0, 160),
      phone: (user.phoneNumber || '').slice(0, 20),
      addresses: [],
      accountStatus: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profile);
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function loginWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(cred.user);
  return cred.user;
}

export async function signupWithEmail(name: string, email: string, password: string): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(cred.user, { displayName: name.trim().slice(0, 100) });
  await ensureUserProfile(cred.user, name.trim());
  try {
    await sendEmailVerification(cred.user);
  } catch {
    // Email verification best effort
  }
  return cred.user;
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  await ensureUserProfile(cred.user);
  return cred.user;
}

export function clearPhoneRecaptcha(): void {
  if (window.zeenkartRecaptchaVerifier) {
    try {
      window.zeenkartRecaptchaVerifier.clear();
    } catch {
      // Ignore cleanup errors
    }
    window.zeenkartRecaptchaVerifier = null;
  }
}

export async function sendIndianPhoneOtp(
  tenDigitMobile: string,
  containerId = 'zeenkart-recaptcha-container'
): Promise<ConfirmationResult> {
  const digits = tenDigitMobile.replace(/\D/g, '');
  if (!/^[6-9][0-9]{9}$/.test(digits)) {
    throw new Error('Enter a valid 10-digit Indian mobile number starting with 6–9.');
  }

  clearPhoneRecaptcha();
  const verifier = new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
  });
  window.zeenkartRecaptchaVerifier = verifier;

  const fullNumber = `+91${digits}`;
  try {
    return await signInWithPhoneNumber(auth, fullNumber, verifier);
  } catch (err) {
    clearPhoneRecaptcha();
    throw err;
  }
}

export async function verifyPhoneOtp(
  confirmation: ConfirmationResult,
  otpCode: string,
  fallbackName?: string
): Promise<User> {
  const cleanCode = otpCode.replace(/\D/g, '');
  if (cleanCode.length !== 6) {
    throw new Error('Please enter the 6-digit OTP sent to your mobile number.');
  }
  const cred = await confirmation.confirm(cleanCode);
  clearPhoneRecaptcha();
  await ensureUserProfile(cred.user, fallbackName);
  return cred.user;
}

export async function requestPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationEmail(): Promise<void> {
  if (!auth.currentUser) throw new Error('Not signed in');
  await sendEmailVerification(auth.currentUser);
}

export async function logoutUser(): Promise<void> {
  clearPhoneRecaptcha();
  await signOut(auth);
}

export async function updateCustomerProfile(
  uid: string,
  updates: { name?: string; phone?: string; addresses?: Address[] }
): Promise<void> {
  const ref = doc(db, 'users', uid);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof updates.name === 'string') payload.name = updates.name.trim().slice(0, 120);
  if (typeof updates.phone === 'string') payload.phone = updates.phone.trim().slice(0, 20);
  if (Array.isArray(updates.addresses)) payload.addresses = updates.addresses.slice(0, 10);

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Console yet. Enable Email/Password or Phone Authentication under Firebase Console → Authentication → Sign-in method, or use "Continue with Google" immediately.';
    case 'auth/billing-not-enabled':
      return 'Firebase Phone OTP SMS delivery requires enabling Phone Sign-In (and Blaze billing or Firebase test phone numbers) in Firebase Console → Authentication → Sign-in method.';
    case 'auth/invalid-phone-number':
      return 'Please enter a valid 10-digit Indian mobile number.';
    case 'auth/invalid-verification-code':
      return 'Incorrect OTP code. Please check the 6-digit SMS code and try again.';
    case 'auth/code-expired':
      return 'This OTP has expired. Please tap Resend OTP to receive a fresh code.';
    case 'auth/captcha-check-failed':
    case 'auth/missing-client-identifier':
      return 'reCAPTCHA verification could not complete on this domain. Ensure your domain is listed under Firebase Console → Authentication → Settings → Authorized domains.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in instead.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please double-check and try again.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}
