import { createFirebaseAdapter } from "@sunbot/auth-kit/firebase";
import { initializeApp, type FirebaseOptions } from "firebase/app";
import { getAuth } from "firebase/auth";
import { AuthProvider, RequireAuth, SignOutButton, useAuth } from "@sunbot/auth-kit";

// Call once from the app entry point, outside React rendering.
export function createPlayhouse(config: FirebaseOptions) {
  const adapter = createFirebaseAdapter(getAuth(initializeApp(config)));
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
