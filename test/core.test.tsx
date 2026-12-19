import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  AuthProvider, RequireAuth, SignOutButton, useAuth, type AuthAdapter, type AuthUser,
} from "@sunbot/auth-kit";

afterEach(cleanup);

function fake() {
  const events: { next(user: AuthUser | null): void; fail(): void; detach(): void }[] = [];
  const adapter: AuthAdapter = {
    subscribe(next, fail) {
      const detach = vi.fn();
      events.push({ next, fail, detach });
      return detach;
    },
    signIn: vi.fn(async () => {}),
    signOut: vi.fn(async () => {}),
  };
  return { adapter, events };
}

function Profile() {
  const { user } = useAuth();
  return <><output>{JSON.stringify(user)}</output><SignOutButton /></>;
}

function app(adapter: AuthAdapter) {
  return <AuthProvider adapter={adapter}>
    <RequireAuth loading="Waiting"><Profile /></RequireAuth>
  </AuthProvider>;
}

const user = { id: "1", email: null, displayName: "One" };

it("switches the adapter under the same screens and drops extra SDK fields", async () => {
  const a = fake(), b = fake();
  const view = render(app(a.adapter));
  const rich = { ...user, credential: "hidden" };
  act(() => a.events[0].next(rich));
  expect(JSON.parse(screen.getByRole("status").textContent!)).toStrictEqual(user);
  view.rerender(app(b.adapter));
  act(() => { a.events[0].next(user); a.events[0].fail(); });
  expect(screen.getByText("Waiting")).toBeTruthy();
  expect(a.events[0].detach).toHaveBeenCalledOnce();
  act(() => b.events[0].next(null));
  await act(async () => { fireEvent.click(screen.getByText("Sign in")); });
  expect(b.adapter.signIn).toHaveBeenCalledOnce();
  expect(a.adapter.signIn).not.toHaveBeenCalled();
  act(() => b.events[0].next({ ...user, id: "2" }));
  expect(screen.getByRole("status").textContent).toContain('"id":"2"');
});

it("shares one listener until the last provider leaves, then restores again", () => {
  const { adapter, events } = fake();
  const a = render(app(adapter)), b = render(app(adapter));
  expect(events).toHaveLength(1);
  act(() => events[0].next(user));
  a.unmount();
  expect(events[0].detach).not.toHaveBeenCalled();
  b.unmount();
  expect(events[0].detach).toHaveBeenCalledOnce();
  render(app(adapter));
  expect(events).toHaveLength(2);
  expect(screen.getByText("Waiting")).toBeTruthy();
});

it("invalidates old callbacks through Strict Mode replay", () => {
  const { adapter, events } = fake();
  const view = render(<StrictMode>{app(adapter)}</StrictMode>);
  expect(events.length).toBeGreaterThan(1);
  act(() => events[0].next(user));
  expect(screen.getByText("Waiting")).toBeTruthy();
  view.unmount();
  events.forEach(e => expect(e.detach).toHaveBeenCalledOnce());
});

it("fails closed after restoration, detaches and retries", () => {
  const { adapter, events } = fake();
  render(app(adapter));
  act(() => events[0].next(user));
  act(() => events[0].fail());
  expect(events[0].detach).toHaveBeenCalledOnce();
  expect(screen.queryByRole("status")).toBeNull();
  fireEvent.click(screen.getByText("Try again"));
  act(() => events[0].next(user));
  expect(screen.getByText("Waiting")).toBeTruthy();
  act(() => events[1].next(null));
  expect(screen.getByText("Sign in")).toBeTruthy();
});

it("handles synchronous exceptions and synchronous failure callbacks", () => {
  const { adapter } = fake();
  const detach = vi.fn();
  adapter.subscribe = () => { throw Error("private"); };
  render(app(adapter));
  expect(screen.getByRole("alert").textContent).not.toContain("private");
  adapter.subscribe = (_, fail) => { fail(); return detach; };
  fireEvent.click(screen.getByText("Try again"));
  expect(detach).toHaveBeenCalledOnce();
  expect(screen.getByRole("alert")).toBeTruthy();
});

it("ignores an earlier action after leaving and returning to an adapter", async () => {
  const a = fake(), b = fake();
  let reject!: (e: Error) => void;
  a.adapter.signIn = () => new Promise<void>((_, fail) => { reject = fail; });
  const view = render(app(a.adapter));
  act(() => a.events[0].next(null));
  fireEvent.click(screen.getByText("Sign in"));
  view.rerender(app(b.adapter));
  view.rerender(app(a.adapter));
  act(() => a.events[1].next(null));
  await act(async () => reject(Error("private")));
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByText("Sign in")).toBeTruthy();
});

it("never renders raw errors or admits a profile without an id", async () => {
  const { adapter, events } = fake();
  adapter.signIn = async () => { throw Error("private"); };
  render(app(adapter));
  act(() => events[0].next(null));
  fireEvent.click(screen.getByText("Sign in"));
  expect((await screen.findByRole("alert")).textContent).toBe("Could not sign in. Please try again.");
  act(() => events[0].next({ ...user, id: "" }));
  expect(screen.queryByRole("status")).toBeNull();
  expect(screen.getByText("Try again")).toBeTruthy();
});
