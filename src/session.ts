export interface AuthUser {
  readonly id: string;
  readonly displayName: string | null;
  readonly email: string | null;
}

export type AuthFailure = "blocked" | "cancelled" | "network" | "unavailable";

export interface AuthAdapter {
  readonly signInLabel?: string;
  /** Emit the restored user or null, then every change. Failure is terminal. */
  subscribe(next: (user: AuthUser | null) => void, fail: () => void): () => void;
  signIn(): Promise<void | AuthFailure>;
  signOut(): Promise<void | AuthFailure>;
}

type Action = "signIn" | "signOut";
interface State {
  ready: boolean;
  user: AuthUser | null;
  pending: Action | null;
  error: string | null;
}

export interface AuthSession extends State {
  signIn(): Promise<void>;
  signOut(): Promise<void>;
  retry(): void;
  signInLabel: string;
}

const initial: State = { ready: false, user: null, pending: null, error: null };

function message(reason: unknown, action: Action) {
  switch (reason) {
    case "blocked": return "Allow pop-ups for this site and try again.";
    case "cancelled": return "Sign-in canceled. Try again when ready.";
    case "network": return "Check your connection and try again.";
    case "unavailable": return "Sign-in is unavailable here. Contact support.";
    default: return action === "signIn" ? "Could not sign in. Please try again." : "Could not sign out. Please try again.";
  }
}

function createStore(adapter: AuthAdapter) {
  let state = initial;
  let generation = 0;
  let revision = 0;
  let unsubscribe: (() => void) | undefined;
  const listeners = new Set<() => void>();

  function publish(value: State) {
    state = value;
    listeners.forEach(notify => notify());
  }

  function stop() {
    generation++;
    const cleanup = unsubscribe;
    unsubscribe = undefined;
    state = initial;
    // Invalidate callbacks first, even if a broken adapter fails to detach.
    try { cleanup?.(); } catch { /* No provider details in the UI. */ }
  }

  function start() {
    const current = ++generation;
    const fail = () => {
      if (generation !== current) return;
      stop();
      publish({ ...initial, error: "Could not check your session. Please try again." });
    };
    try {
      const detach = adapter.subscribe(user => {
        if (current !== generation) return;
        if (user !== null && (!user || typeof user.id !== "string" || !user.id.trim())) {
          fail();
          return;
        }
        revision++;
        // Whitelist fields even if a structural subtype carries SDK data.
        const profile = user === null ? null : Object.freeze({
          id: user.id,
          displayName: typeof user.displayName === "string" ? user.displayName : null,
          email: typeof user.email === "string" ? user.email : null,
        });
        publish({ ...state, ready: true, user: profile, error: null });
      }, fail);
      if (generation === current) unsubscribe = detach;
      else detach(); // Failure may arrive before subscribe returns.
    } catch { fail(); }
  }

  async function run(action: Action) {
    if (!state.ready || state.pending || (action === "signIn") !== (state.user === null)) return;
    const current = generation;
    const before = revision;
    publish({ ...state, pending: action, error: null });
    let error = null;
    try {
      const failure = await adapter[action]();
      if (failure !== undefined) error = message(failure, action);
    } catch { error = message(null, action); }
    if (current === generation) {
      publish({ ...state, pending: null, error: before === revision ? error : null });
    }
  }

  return {
    snapshot: () => state,
    serverSnapshot: () => initial,
    subscribe(notify: () => void) {
      listeners.add(notify);
      if (listeners.size === 1) start();
      return () => {
        if (listeners.delete(notify) && !listeners.size) stop();
      };
    },
    actions: {
      signInLabel: adapter.signInLabel ?? "Sign in",
      signIn: () => run("signIn"),
      signOut: () => run("signOut"),
      retry() {
        if (!listeners.size || state.ready || !state.error) return;
        stop();
        publish(initial);
        start();
      },
    },
  };
}

const stores = new WeakMap<AuthAdapter, ReturnType<typeof createStore>>();
export function storeFor(adapter: AuthAdapter) {
  let store = stores.get(adapter);
  if (!store) {
    store = createStore(adapter);
    stores.set(adapter, store);
  }
  return store;
}
