import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  sendPasswordResetEmail,
  sendEmailVerification,
  verifyPasswordResetCode,
  confirmPasswordReset,
  applyActionCode,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  getAdditionalUserInfo,
  type UserCredential,
  type User,
} from "firebase/auth";
import { getFirebaseAuth } from "../firebase";
import { ensureUserProfile } from "./firestore";
import { useAppStore } from "../store/useAppStore";
import type { UserProfile } from "../types";

const LOGIN_PREFS_KEY = "modular_medico_login_prefs";

export interface LoginPrefs {
  /** "Save login details": stay signed in on this device + remember the email. Default ON. */
  remember: boolean;
  email: string;
}

/** Saved login preference. Only the email is ever stored — never the password. */
export function getLoginPrefs(): LoginPrefs {
  try {
    const raw = localStorage.getItem(LOGIN_PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<LoginPrefs>;
      return { remember: p.remember !== false, email: p.remember === false ? "" : p.email || "" };
    }
  } catch {
    // ignore (private mode / corrupted value)
  }
  return { remember: true, email: "" };
}

function saveLoginPrefs(remember: boolean, email: string) {
  try {
    localStorage.setItem(LOGIN_PREFS_KEY, JSON.stringify({ remember, email: remember ? email : "" }));
  } catch {
    // ignore
  }
}

/** remember=true -> session survives closing the browser; false -> ends when the tab/browser closes. */
async function applyPersistence(remember: boolean) {
  try {
    await setPersistence(getFirebaseAuth(), remember ? browserLocalPersistence : browserSessionPersistence);
  } catch (e) {
    console.warn("Could not set auth persistence:", e);
  }
}

export function subscribeAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(getFirebaseAuth(), callback);
}

export async function signUp(name: string, email: string, password: string, college: string, mbbsYear: string, remember = true) {
  const cleanEmail = email.trim();
  const cleanName = name.trim();
  const cleanCollege = college.trim().slice(0, 100);

  await applyPersistence(remember);
  const cred = await createUserWithEmailAndPassword(getFirebaseAuth(), cleanEmail, password);
  saveLoginPrefs(remember, cleanEmail);
  // Verification email (non-blocking: the student can use the app while it's pending).
  try {
    await sendEmailVerification(cred.user);
  } catch (e) {
    console.warn("Could not send verification email:", e);
  }
  if (cleanName) {
    try {
      await updateProfile(cred.user, { displayName: cleanName });
    } catch (e) {
      console.warn("Could not update auth profile displayName:", e);
    }
  }
  try {
    await ensureUserProfile(cred.user.uid, cleanEmail, cleanName, { college: cleanCollege, mbbsYear });
  } catch (e) {
    console.warn("Firestore profile initialization skipped or offline:", e);
  }

  const initialProfile: UserProfile = {
    uid: cred.user.uid,
    displayName: cleanName || "Student",
    email: cleanEmail,
    createdAt: Date.now(),
    streak: 0,
    lastActiveDate: null,
    dailyGoalTarget: 50,
    dailyGoalDate: null,
    dailyGoalCount: 0,
    premium: false,
    premiumExpiry: null,
    college: cleanCollege,
    mbbsYear,
  };
  useAppStore.getState().setAuthUser(cred.user.uid, cleanEmail, cleanName || "Student");
  useAppStore.getState().setProfile(initialProfile);

  return cred.user;
}

export async function logIn(email: string, password: string, remember = true) {
  const cleanEmail = email.trim();

  await applyPersistence(remember);
  const cred = await signInWithEmailAndPassword(getFirebaseAuth(), cleanEmail, password);
  saveLoginPrefs(remember, cleanEmail);
  const displayName = cred.user.displayName || "";
  try {
    await ensureUserProfile(cred.user.uid, cred.user.email || cleanEmail, displayName);
  } catch (e) {
    console.warn("Firestore ensureUserProfile error on login:", e);
  }

  useAppStore.getState().setAuthUser(cred.user.uid, cred.user.email || cleanEmail, displayName || "Student");
  return cred.user;
}

export interface GoogleResult {
  user: User;
  /** True the first time this Google account signs in (a new student account was just created). */
  isNew: boolean;
}

async function finishGoogle(cred: UserCredential, remember: boolean): Promise<GoogleResult> {
  const user = cred.user;
  const email = user.email || "";
  try {
    // Creates users/{uid} on first sign-in; college + MBBS year are collected later by the Home banner.
    await ensureUserProfile(user.uid, email, user.displayName || "");
  } catch (e) {
    console.warn("Firestore ensureUserProfile error on Google sign-in:", e);
  }
  saveLoginPrefs(remember, email);
  useAppStore.getState().setAuthUser(user.uid, email, user.displayName || "Student");
  return { user, isNew: !!getAdditionalUserInfo(cred)?.isNewUser };
}

/** "Continue with Google". Uses a popup; if the browser blocks it, falls back to a full-page redirect. */
export async function signInWithGoogle(remember = true): Promise<GoogleResult | null> {
  await applyPersistence(remember);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    return await finishGoogle(await signInWithPopup(getFirebaseAuth(), provider), remember);
  } catch (e) {
    const code = (e as { code?: string })?.code;
    if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
      await signInWithRedirect(getFirebaseAuth(), provider);
      return null; // the page navigates away; the result is picked up by completeGoogleRedirect()
    }
    throw e;
  }
}

/** Call once on the login page: finishes a Google sign-in that went through the redirect fallback. */
export async function completeGoogleRedirect(): Promise<GoogleResult | null> {
  const cred = await getRedirectResult(getFirebaseAuth());
  return cred ? finishGoogle(cred, getLoginPrefs().remember) : null;
}

export async function logOut() {
  try {
    await signOut(getFirebaseAuth());
  } catch (e) {
    console.warn("Firebase signOut error:", e);
  }
  useAppStore.getState().setAuthUser(null, null, "");
  useAppStore.getState().setProfile(null);
}

/** Forgot password: Firebase emails a reset link to the address (if an account exists for it). */
export async function sendPasswordReset(email: string) {
  await sendPasswordResetEmail(getFirebaseAuth(), email.trim());
}

/** Step 1 of the reset link: checks the code in the link and returns the account's email. */
export const verifyResetCode = (code: string) => verifyPasswordResetCode(getFirebaseAuth(), code);

/** Step 2: sets the new password. */
export const confirmReset = (code: string, newPassword: string) => confirmPasswordReset(getFirebaseAuth(), code, newPassword);

/** Confirms the email address from a verification link. */
export const applyEmailCode = (code: string) => applyActionCode(getFirebaseAuth(), code);

/** Re-sends the "verify your email" message to the signed-in user. */
export async function resendVerificationEmail() {
  const user = getFirebaseAuth().currentUser;
  if (!user) throw new Error("Please log in first.");
  await sendEmailVerification(user);
}

/** Re-checks with Firebase whether the signed-in user has verified their email yet. */
export async function refreshEmailVerified(): Promise<boolean> {
  const user = getFirebaseAuth().currentUser;
  if (!user) return false;
  await user.reload();
  return user.emailVerified;
}

/** Human-readable message for the most common Firebase Auth error codes. */
export function authErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code || "";
  const map: Record<string, string> = {
    "auth/email-already-in-use": "That email is already registered — please log in instead.",
    "auth/invalid-email": "Please enter a valid email address (e.g. name@example.com).",
    "auth/weak-password": "Password must be at least 6 characters.",
    "auth/user-not-found": "No account found with that email.",
    "auth/wrong-password": "Incorrect password. Please check your credentials.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/too-many-requests": "Too many failed attempts. Please wait a minute before trying again.",
    "auth/network-request-failed": "Network error — please check your connection and try again.",
    "auth/operation-not-allowed": "Email sign-up is not enabled in Firebase Console. Please contact support.",
    "auth/admin-restricted-operation": "Sign-up is currently restricted. Please contact support.",
    "auth/unauthorized-domain": "This domain is not authorized in Firebase Auth.",
    "auth/popup-blocked": "Your browser blocked the Google sign-in window. Please allow pop-ups and try again.",
    "auth/cancelled-popup-request": "Google sign-in was cancelled. Please try again.",
    "auth/account-exists-with-different-credential": "An account with this email already exists. Log in with your email and password instead.",
    "auth/expired-action-code": "This link has expired. Please request a new one.",
    "auth/invalid-action-code": "This link is invalid or has already been used. Please request a new one.",
    "auth/missing-email": "Please enter your email address.",
    "auth/user-disabled": "This account has been disabled. Please contact support.",
    "auth/popup-closed-by-user": "Sign-in popup was closed before completion.",
  };
  return map[code] || (err instanceof Error ? err.message : "Authentication error. Please check your inputs and try again.");
}
