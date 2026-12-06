import type { FirebaseOptions } from "firebase/app";

// Sign-in and cloud sync switch on when this holds your Firebase web app config.
// Firebase console > Project settings > General > Your apps > Web app > "SDK setup and configuration" > Config.
// A Firebase web config isn't a secret: it's meant to ship in the page. firestore.rules is what keeps
// each person's data private (only they can read or write their own document).
export const firebaseConfig: FirebaseOptions | null = {
  apiKey: "AIzaSyCzK2bg3GJblcFhGhU2eZKtxTN6yP8RO58",
  authDomain: "cp-trainer-37d79.firebaseapp.com",
  projectId: "cp-trainer-37d79",
  storageBucket: "cp-trainer-37d79.firebasestorage.app",
  messagingSenderId: "509982399740",
  appId: "1:509982399740:web:2fa94668275e3251fe0b79",
  measurementId: "G-1LRZZTCLGN",
};
