"use client";

import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from "react";
import { storeFor, type AuthAdapter, type AuthSession } from "./session.js";
export type { AuthAdapter, AuthFailure, AuthSession, AuthUser } from "./session.js";

const Session = createContext<AuthSession | null>(null);

export function useAuth(): AuthSession {
  const value = useContext(Session);
  if (!value) throw new Error("Wrap this component in <AuthProvider>.");
  return value;
}

export function AuthProvider({ adapter, children }: { adapter: AuthAdapter; children: ReactNode }) {
  const store = storeFor(adapter);
  // Reset local screen state even if the next adapter is already signed in.
  const [source, setSource] = useState({ adapter, key: 0 });
  const state = useSyncExternalStore(store.subscribe, store.snapshot, store.serverSnapshot);
  if (source.adapter !== adapter) {
    setSource({ adapter, key: source.key + 1 });
    return null;
  }
  return <Session.Provider key={source.key} value={{ ...state, ...store.actions }}>{children}</Session.Provider>;
}

type ButtonProps = { className?: string };

function ActionButton({ login, className }: ButtonProps & { login: boolean }) {
  const { ready, user, pending, error, signIn, signInLabel, signOut } = useAuth();
  if (!ready || login !== (user === null)) return null;
  const label = login ? signInLabel : "Sign out";
  const busyLabel = login ? "Signing in…" : "Signing out…";
  return <>
    <button type="button" className={className} disabled={!!pending}
      onClick={login ? signIn : signOut}>
      {pending ? busyLabel : label}
    </button>
    {error && <p role="alert">{error}</p>}
  </>;
}

export function SignInButton(props: ButtonProps) {
  return <ActionButton {...props} login />;
}

/** @deprecated Use SignInButton. The configured adapter determines the provider. */
export const GoogleSignInButton = SignInButton;

export function SignOutButton(props: ButtonProps) {
  return <ActionButton {...props} login={false} />;
}

export function RequireAuth({ children, loading = null, fallback = <SignInButton /> }: {
  children: ReactNode;
  loading?: ReactNode;
  fallback?: ReactNode;
}) {
  const { ready, user, error, retry } = useAuth();
  if (!ready && error) return <>
    <p role="alert">{error}</p>
    <button type="button" onClick={retry}>Try again</button>
  </>;
  return <>{!ready ? loading : user ? children : fallback}</>;
}
