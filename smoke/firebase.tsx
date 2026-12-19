import { AuthProvider, RequireAuth } from "@sunbot/auth-kit";
import { createFirebaseAdapter } from "@sunbot/auth-kit/firebase";
import { initializeApp } from "firebase/app";
import { initializeAuth, inMemoryPersistence } from "firebase/auth";
const auth = initializeAuth(initializeApp({ apiKey: "local-placeholder", projectId: "demo-local" }),
  { persistence: inMemoryPersistence });
export const app = <AuthProvider adapter={createFirebaseAdapter(auth)}>
  <RequireAuth>Private</RequireAuth>
</AuthProvider>;
