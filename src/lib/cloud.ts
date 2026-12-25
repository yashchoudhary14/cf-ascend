// Firebase sign-in and the cloud copy of your progress. Loaded on demand, so the app stays small and
// works the same with no config: everything here is skipped when firebaseConfig is null.
import type { User } from "firebase/auth";
import { firebaseConfig } from "../firebase-config";

export const cloudEnabled = firebaseConfig !== null;

export interface CloudUser {
  uid: string;
  name: string;
  email: string;
  photo: string | null;
}
export interface CloudDoc {
  json: string;
  at: number; // ms, set by the device that wrote it
}

async function loadKit() {
  const [{ initializeApp }, auth, fs] = await Promise.all([import("firebase/app"), import("firebase/auth"), import("firebase/firestore")]);
  const app = initializeApp(firebaseConfig!);
  return { auth, fs, a: auth.getAuth(app), db: fs.getFirestore(app) };
}
let kit: ReturnType<typeof loadKit> | null = null;
const getKit = () => (cloudEnabled ? (kit ??= loadKit()) : Promise.reject(new Error("Cloud sync is off")));

const toUser = (u: User): CloudUser => ({
  uid: u.uid,
  name: u.displayName || u.email?.split("@")[0] || "You",
  email: u.email || "",
  photo: u.photoURL,
});

export async function watchUser(cb: (u: CloudUser | null) => void): Promise<() => void> {
  const k = await getKit();
  k.auth.getRedirectResult(k.a).catch(() => {}); // completes a redirect sign-in (the popup fallback)
  return k.auth.onAuthStateChanged(k.a, (u) => cb(u ? toUser(u) : null));
}

export async function signInGoogle() {
  const k = await getKit();
  const provider = new k.auth.GoogleAuthProvider();
  try {
    await k.auth.signInWithPopup(k.a, provider);
  } catch (e) {
    if (codeOf(e) === "auth/popup-blocked") await k.auth.signInWithRedirect(k.a, provider);
    else throw e;
  }
}
export async function signInEmail(email: string, password: string) {
  const k = await getKit();
  await k.auth.signInWithEmailAndPassword(k.a, email, password);
}
export async function createAccount(email: string, password: string) {
  const k = await getKit();
  await k.auth.createUserWithEmailAndPassword(k.a, email, password);
}
export async function resetPassword(email: string) {
  const k = await getKit();
  await k.auth.sendPasswordResetEmail(k.a, email);
}
export async function signOutCloud() {
  const k = await getKit();
  await k.auth.signOut(k.a);
}

// Live view of users/{uid}. Skips snapshots of this device's own unsent writes.
export async function watchDoc(uid: string, cb: (d: CloudDoc | null) => void, onError: (e: unknown) => void): Promise<() => void> {
  const k = await getKit();
  return k.fs.onSnapshot(
    k.fs.doc(k.db, "users", uid),
    (snap) => {
      if (snap.metadata.hasPendingWrites) return;
      const v = snap.data();
      cb(v && typeof v.json === "string" ? { json: v.json, at: Number(v.at) || 0 } : null);
    },
    onError
  );
}
export async function pushDoc(uid: string, json: string, at: number) {
  const k = await getKit();
  await k.fs.setDoc(k.fs.doc(k.db, "users", uid), { json, at, app: "yc-cp", v: 1, updated: k.fs.serverTimestamp() });
}

// ---------- the coach link ----------
// A read-only text copy of your progress at shared/{id}. The id is long and random, the collection can't be
// listed, and only the account that made a page can change or delete it (see firestore.rules).
export const coachUrl = (id: string) =>
  `https://firestore.googleapis.com/v1/projects/${firebaseConfig?.projectId}/databases/(default)/documents/shared/${id}`;
export const newCoachId = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => b.toString(16).padStart(2, "0")).join("");
export async function pushShared(id: string, owner: string, text: string) {
  const k = await getKit();
  await k.fs.setDoc(k.fs.doc(k.db, "shared", id), { owner, text, at: Date.now() });
}
export async function deleteShared(id: string) {
  const k = await getKit();
  await k.fs.deleteDoc(k.fs.doc(k.db, "shared", id));
}

function codeOf(e: unknown): string {
  return typeof e === "object" && e && "code" in e ? String((e as { code: unknown }).code) : "";
}

// Plain-language versions of Firebase errors. null means "nothing to show" (e.g. the popup was closed).
export function authMessage(e: unknown): string | null {
  switch (codeOf(e)) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return null;
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "That email and password don't match an account.";
    case "auth/invalid-email":
      return "That doesn't look like an email address.";
    case "auth/email-already-in-use":
      return "That email already has an account. Sign in instead.";
    case "auth/weak-password":
      return "Use a password with at least 6 characters.";
    case "auth/too-many-requests":
      return "Too many tries. Wait a few minutes, then try again.";
    case "auth/network-request-failed":
      return "Couldn't reach the sign-in server. Check your connection.";
    case "auth/unauthorized-domain":
      return "This site's address isn't on the Firebase project's authorized domains yet.";
    case "auth/operation-not-allowed":
      return "This sign-in method isn't turned on in the Firebase project yet.";
    default:
      return "Sign-in didn't work. Try again.";
  }
}
