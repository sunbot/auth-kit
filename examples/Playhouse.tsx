import { createFirebaseAdapter } from "@sunbot/auth-kit/firebase";
import { initializeApp, type FirebaseOptions } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { AuthProvider, RequireAuth, SignOutButton, useAuth } from "@sunbot/auth-kit";

// For a new app, call once outside React rendering. The host owns persistence.
export function createPlayhouse(config: FirebaseOptions) {
  return createPlayhouseForAuth(getAuth(initializeApp(config)));
}

// Existing hosts can reuse their configured Firebase 12 or 13.5.1 Auth instance.
export function createPlayhouseForAuth(auth: Auth) {
  const adapter = createFirebaseAdapter(auth);
  return function Playhouse() {
    return (
      <AuthProvider adapter={adapter}>
        <RequireAuth loading={<p role="status">Checking your session…</p>}>
          <Welcome />
          <SignOutButton />
        </RequireAuth>
      </AuthProvider>
    );
  };
}

function Welcome() {
  const { user } = useAuth();
  return <h1>Welcome to Playhouse{user?.displayName ? ", " + user.displayName : ""}</h1>;
}
