import { createFirebaseAdapter } from "@sunbot/auth-kit/firebase";
import { it, expect } from "vitest";
import { render } from "@testing-library/react";
import { initializeApp, deleteApp } from "firebase/app";
import { initializeAuth, inMemoryPersistence } from "firebase/auth";
import { AuthProvider, RequireAuth } from "@sunbot/auth-kit";

it("settles signed out with the real Firebase SDK and empty memory storage", async () => {
  const app = initializeApp({ apiKey: "local-placeholder", projectId: "demo-local" });
  const auth = initializeAuth(app, { persistence: inMemoryPersistence });
  const view = render(
    <AuthProvider adapter={createFirebaseAdapter(auth)}><RequireAuth>Private</RequireAuth></AuthProvider>
  );
  try {
    expect(await view.findByRole("button", { name: "Sign in with Google" })).toBeTruthy();
    expect(view.queryByText("Private")).toBeNull();
  } finally {
    view.unmount();
    await deleteApp(app);
  }
});
