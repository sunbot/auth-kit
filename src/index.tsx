"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut,
  type Auth, type User,
} from "firebase/auth";

type Action = "signIn" | "signOut";
export interface AuthSession {
  ready: boolean;
  user: User | null;
  pending: Action | null;
  error: string | null;
  signInWithGoogle(): Promise<void>;
  signOut(): Promise<void>;
}

const Session = createContext<AuthSession | null>(null);

export function useAuth(): AuthSession {
  const value = useContext(Session);
  if (!value) throw new Error("Wrap this component in <AuthProvider>.");
  return value;
}

function message(error: unknown, action: Action) {
  const code = error && typeof error === "object" && "code" in error ? error.code : null;
  switch (code) {
    case "auth/popup-blocked": return "Allow pop-ups for this site and try again.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request": return "Sign-in canceled. Try again when ready.";
    case "auth/network-request-failed": return "Check your connection and try again.";
    case "auth/unauthorized-domain":
    case "auth/operation-not-allowed": return "Google sign-in is unavailable here. Contact support.";
    default: return action === "signIn" ? "Could not sign in. Please try again." : "Could not sign out. Please try again.";
  }
}

type ProviderProps = { auth: Auth; children: ReactNode };

export function AuthProvider({ auth, children }: ProviderProps) {
  // Remount the entire session before rendering children with a different Auth.
  const [source, setSource] = useState({ auth, generation: 0 });
  if (source.auth !== auth) {
    setSource({ auth, generation: source.generation + 1 });
    return null;
  }
  return <SessionProvider key={source.generation} auth={auth}>{children}</SessionProvider>;
}

function SessionProvider({ auth, children }: ProviderProps) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Action | null>(null);
  const busy = useRef(false);
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, next => {
      if (active) {
        setUser(next);
        setError(null);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [auth]);

  async function run(action: Action) {
    if (user === undefined || busy.current || (action === "signIn") !== (user === null)) return;
    busy.current = true;
    setPending(action);
    setError(null);
    try {
      if (action === "signIn") await signInWithPopup(auth, new GoogleAuthProvider());
      else await firebaseSignOut(auth);
    } catch (reason) {
      setError(message(reason, action));
    } finally {
      busy.current = false;
      setPending(null);
    }
  }

  return <Session.Provider value={{
    user: user ?? null, ready: user !== undefined, pending, error,
    signInWithGoogle: () => run("signIn"), signOut: () => run("signOut"),
  }}>{children}</Session.Provider>;
}

type ButtonProps = { className?: string };

function ActionButton({ action, className }: ButtonProps & { action: Action }) {
  const { ready, user, pending, error, signInWithGoogle, signOut } = useAuth();
  const login = action === "signIn";
  if (!ready || login !== (user === null)) return null;
  return <>
    <button type="button" className={className} disabled={!!pending}
      onClick={login ? signInWithGoogle : signOut}>
      {login
        ? pending ? "Signing in…" : "Sign in with Google"
        : pending ? "Signing out…" : "Sign out"}
    </button>
    {error && <p role="alert">{error}</p>}
  </>;
}

export function GoogleSignInButton(props: ButtonProps) {
  return <ActionButton {...props} action="signIn" />;
}

export function SignOutButton(props: ButtonProps) {
  return <ActionButton {...props} action="signOut" />;
}

export function RequireAuth({ children, loading = null, fallback = <GoogleSignInButton /> }: {
  children: ReactNode;
  loading?: ReactNode;
  fallback?: ReactNode;
}) {
  const { ready, user } = useAuth();
  return <>{!ready ? loading : user ? children : fallback}</>;
}
