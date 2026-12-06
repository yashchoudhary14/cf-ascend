import type { FirebaseOptions } from "firebase/app";

// Sign-in and cloud sync switch on when this holds your Firebase web app config.
// Firebase console > Project settings > General > Your apps > Web app > "SDK setup and configuration" > Config.
// Paste the object it shows, e.g. { apiKey: "...", authDomain: "...", projectId: "...", appId: "..." }.
// A Firebase web config isn't a secret: it's meant to ship in the page. firestore.rules is what keeps
// each person's data private (only they can read or write their own document).
export const firebaseConfig: FirebaseOptions | null = null;
