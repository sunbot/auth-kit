import { createFirebaseAdapter } from "@sunbot/auth-kit/firebase";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AuthProvider, RequireAuth, SignOutButton, GoogleSignInButton } from "@sunbot/auth-kit";
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type Auth, type User } from "firebase/auth";

vi.mock("firebase/auth", async importOriginal => ({
  ...await importOriginal<typeof import("firebase/auth")>(),
  onAuthStateChanged: vi.fn(), signInWithPopup: vi.fn(), signOut: vi.fn(),
}));

const auth = {} as Auth;
const user = { uid: "one" } as User;
const unsubscribe = vi.fn();
let emit: (user: User | null) => void;
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(onAuthStateChanged).mockImplementation((_, observer) => {
    if (typeof observer !== "function") throw Error("Expected a callback");
    emit = observer;
    return unsubscribe;
  });
});
afterEach(cleanup);

function app(source = auth) {
  return <AuthProvider adapter={createFirebaseAdapter(source)}>
    <RequireAuth loading="Restoring" fallback={<GoogleSignInButton />}>
      <h1>Playhouse</h1><SignOutButton />
    </RequireAuth>
  </AuthProvider>;
}

it("withholds both branches until restoration and reacts to external logout", () => {
  render(app());
  expect(screen.getByText("Restoring")).toBeTruthy();
  expect(screen.queryByRole("heading")).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
  act(() => emit(user));
  expect(screen.getByRole("heading")).toBeTruthy();
  act(() => emit(null));
  expect(screen.queryByRole("heading")).toBeNull();
  expect(screen.getByRole("button", { name: "Sign in with Google" })).toBeTruthy();
});

it("starts one Google popup and follows the observer through sign-out", async () => {
  render(app());
  act(() => emit(null));
  const button = screen.getByRole("button") as HTMLButtonElement;
  let finish!: () => void;
  vi.mocked(signInWithPopup).mockImplementationOnce(() => new Promise(resolve => {
    finish = () => resolve({ user } as import("firebase/auth").UserCredential);
  }));
  fireEvent.click(button);
  expect(button.disabled).toBe(true);
  fireEvent.click(button);
  await act(async () => finish());
  expect(signInWithPopup).toHaveBeenCalledTimes(1);
  expect(signInWithPopup).toHaveBeenCalledWith(auth, expect.any(GoogleAuthProvider));
  expect(screen.queryByRole("heading")).toBeNull();
  act(() => emit(user));
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Sign out" })); });
  expect(signOut).toHaveBeenCalledWith(auth);
  act(() => emit(null));
  expect(screen.queryByRole("heading")).toBeNull();
});

it("offers a safe, retryable popup error via the default guard", async () => {
  vi.mocked(signInWithPopup).mockRejectedValueOnce({ code: "auth/popup-blocked", message: "raw" });
  render(<AuthProvider adapter={createFirebaseAdapter(auth)}><RequireAuth>Private</RequireAuth></AuthProvider>);
  act(() => emit(null));
  fireEvent.click(screen.getByRole("button"));
  expect((await screen.findByRole("alert")).textContent).toBe("Allow pop-ups for this site and try again.");
  await act(async () => { fireEvent.click(screen.getByRole("button")); });
  expect(screen.queryByRole("alert")).toBeNull();
});

it("keeps the session on failed logout", async () => {
  vi.mocked(signOut).mockRejectedValueOnce(Error("raw"));
  render(app());
  act(() => emit(user));
  fireEvent.click(screen.getByRole("button"));
  expect((await screen.findByRole("alert")).textContent).toMatch(/Could not sign out/);
  expect(screen.getByRole("heading")).toBeTruthy();
});

it("cleans up both subscriptions and ignores late events from the first app", () => {
  const view = render(app());
  const previous = emit;
  act(() => emit(user));
  view.rerender(app({} as Auth));
  expect(unsubscribe).toHaveBeenCalledTimes(1);
  act(() => previous(user));
  expect(screen.getByText("Restoring")).toBeTruthy();
  expect(screen.queryByRole("heading")).toBeNull();
  view.unmount();
  expect(unsubscribe).toHaveBeenCalledTimes(2);
});
