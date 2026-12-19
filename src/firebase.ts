import {
  GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type Auth,
} from "firebase/auth";
import type { AuthAdapter, AuthFailure } from "./session.js";

function failure(reason: unknown): AuthFailure {
  const code = reason && typeof reason === "object" && "code" in reason ? reason.code : null;
  switch (code) {
    case "auth/popup-blocked": return "blocked";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request": return "cancelled";
    case "auth/network-request-failed": return "network";
    case "auth/unauthorized-domain":
    case "auth/operation-not-allowed": return "unavailable";
    default: throw new Error("Authentication failed");
  }
}

export function createFirebaseAdapter(auth: Auth): AuthAdapter {
  return {
    signInLabel: "Sign in with Google",
    subscribe(next, fail) {
      return onAuthStateChanged(auth, user => next(user ? {
        id: user.uid, displayName: user.displayName, email: user.email,
      } : null), fail);
    },
    async signIn() {
      try { await signInWithPopup(auth, new GoogleAuthProvider()); }
      catch (reason) { return failure(reason); }
    },
    async signOut() {
      try { await signOut(auth); }
      catch (reason) { return failure(reason); }
    },
  };
}
