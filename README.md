# @sunbot/auth-kit 0.3.0

A reusable session library for React 18.2 or 19, using ES modules. The React core takes a session adapter. Only the optional Google popup adapter imports Firebase. The [v0.3.0 branch](https://github.com/sunbot/auth-kit/tree/v0.3.0) contains the source and prebuilt archive. The npm private flag prevents registry publication.

## Compatibility

| Consumer | Install alongside the kit | Verification |
|---|---|---|
| React core | React and React DOM | A clean consumer renders with a local adapter and no Firebase |
| Google popup on Firebase 12 | The existing `^12.0.0` peer range remains supported | Matrix uses 12.19.0 for backwards compatibility |
| Google popup on Firebase 13 | Pin `firebase@13.5.1` exactly | Matrix uses 13.5.1. Test other releases before expanding the peer range |

Use Node 24.12 or later in the 24.x line and npm 11 for development. The Firebase 13.5.1 Auth dependency requires Node 24.12 or newer. The kit does not impose that SDK requirement on core-only consumers. Review the host's dependency audit independently. The Firebase 12 compatibility check exercises an older SDK whose Firestore dependency includes [a gRPC advisory](https://github.com/advisories/GHSA-m9gg-hp2v-232j).

## Install from GitHub

In a project with React and React DOM installed, run

```sh
npm install --strict-peer-deps https://raw.githubusercontent.com/sunbot/auth-kit/v0.3.0/sunbot-auth-kit-0.3.0.tgz
```

For the Google adapter, also install the host SDK. For a new Firebase 13 app use `npm install --save-exact firebase@13.5.1`. For a reproducible deployment, replace `v0.3.0` in the archive URL with the full reviewed Git commit SHA and commit the consumer lockfile.

## Local installation

After installing the development dependencies in this checkout, run `npm pack` to build the local archive. In a separate test app with React and React DOM installed, use the archive path on your machine.

```sh
npm install --strict-peer-deps /path/to/sunbot-auth-kit-0.3.0.tgz
```

For the Google adapter, install the chosen SDK in the same consumer. A new test app targeting the verified 13 release can install both together.

```sh
npm install --strict-peer-deps --save-exact /path/to/sunbot-auth-kit-0.3.0.tgz firebase@13.5.1
```

An existing Firebase 12 host can keep its SDK pin when replacing the kit. Review the lockfile and run the host's build, type checks, sign-in and permission tests. Confirm the app and the adapter resolve the same SDK. Never use forced peer resolution.

## Playhouse with Google

Use the app's own registered Firebase web configuration. In Firebase Authentication enable Google, choose the support email and authorize each app domain, including localhost if used. Never embed service account credentials. [Firebase setup](https://firebase.google.com/docs/auth/web/google-signin)

```tsx
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { AuthProvider, RequireAuth, SignOutButton } from "@sunbot/auth-kit";
import { createFirebaseAdapter } from "@sunbot/auth-kit/firebase";
import { firebaseConfig } from "./firebaseConfig";

const adapter = createFirebaseAdapter(getAuth(initializeApp(firebaseConfig)));

export function App() {
  return (
    <AuthProvider adapter={adapter}>
      <RequireAuth loading={<p>Checking session…</p>}>
        <h1>Playhouse</h1>
        <SignOutButton />
      </RequireAuth>
    </AuthProvider>
  );
}
```

Reuse an existing Auth instance if already initialized. Create the adapter once outside rendering. The included [Playhouse example](examples/Playhouse.tsx) provides `createPlayhouseForAuth(auth)` for an existing instance or `createPlayhouse(firebaseConfig)` for a new app. Call one factory once and mount the returned component. These helpers belong to the example and are outside the package exports. The host controls persistence. This adapter launches a browser popup directly from a click. Test popup restrictions on target browsers. No mobile redirect or native flow is included.

## Migrating from 0.2.0

The public functions, types and adapter behavior are unchanged. Keep session persistence, membership checks and backend trust in the host. If the host later upgrades Firebase, update the SDK and any separately pinned Firebase modules together. To undo an upgrade, restore both prior pins and the previous lockfile, reinstall and retest. An older kit paired with Firebase 13 can fail to load its adapter.

## Migrating from 0.1.0

Version 0.2.0 changes the API. Use the [local installation steps](#local-installation) in a test app and update the integration below. Apps still using the v0.1.0 URL keep their existing API.

- Change `<AuthProvider auth={auth}>` to `<AuthProvider adapter={adapter}>` with the stable adapter above.
- Use `useAuth().signIn()` in place of signInWithGoogle(). Use SignInButton in place of GoogleSignInButton. The deprecated alias follows the active adapter. SignOutButton, signOut(), RequireAuth and useAuth remain at the root.
- Read user.id instead of user.uid. Only id, displayName and email are available. Name and email may be null. Keep SDK-specific work in the host integration, outside shared screens.
- No user migration is needed just to upgrade with the same Firebase project. Switching identity providers requires a separate account mapping and linking plan. IDs are provider-specific. Never assume matching email addresses prove ownership.

## Implementing another adapter

Import the AuthAdapter and AuthUser types from @sunbot/auth-kit. Wire an established provider SDK at the app boundary. Pass the new adapter to the same screens. See test/core.test.tsx for a test-only fake and a live adapter swap in jsdom.

- subscribe(next, fail) returns a synchronous cleanup function. Call next with a normalized user with a nonempty string id, or null for signed out, after restoring the session and on every change. Until the first event, ready is false. Call fail for a terminal subscription failure. The guard closes, shows a safe message and offers retry. Detach must release the listener.
- signIn() and signOut() return promises. Resolve with no value on success or a safe category (blocked, cancelled, network, unavailable) on failure. Unexpected exceptions get generic messages. The observer alone changes the user. Optional signInLabel supplies static button text.
- useAuth() returns ready, user, pending (signIn, signOut or null), error, signInLabel, signIn(), signOut() and retry(). Inspect error for handled failures. RequireAuth shows loading while restoring, fallback when signed out (default SignInButton), and children after authentication. Buttons accept className.
- Providers sharing one adapter share a listener and action lock. The last unmount releases it. Replacing an adapter remounts the subtree and ignores obsolete events. It cannot cancel external popups, revoke old sessions or migrate data. Handle those separately in the host.

## Authorization and testing

The guard controls rendering only. Each host owns account migration, linking, permissions, data and backend integration. Verify provider tokens on the server and enforce per-resource authorization there and in applicable security rules. Replacing a client adapter does not update server trust. Never pass tokens through the profile or use a client profile as proof of access.

From the source checkout on a machine with Bash, run the following checks.

```sh
npm ci --strict-peer-deps --ignore-scripts
npm run test:compat
npm audit
npm audit --omit=dev
```

The compatibility command runs strict type checks and Vitest against the locked Firebase 13 dependency, then against 12.19.0 in a temporary source copy. It builds a fresh archive and installs it in three isolated React 19 consumers. Each compiles and renders in jsdom. The core check verifies the SDK is absent. The Google cases load the packaged example, check the resolved SDK version and verify that the signed-out screen hides private content. The temporary projects are removed on exit.

The source tests exercise mocked popup actions and real initialization with in-memory persistence. Before rollout, test cancellation, popup blocking, sign-in, refresh, sign-out, protected navigation and denied backend access in an approved environment, including target mobile browsers.

## License

[MIT License](LICENSE) © 2026 Sunbot. Include the copyright and permission notice when redistributing copies or substantial portions of the kit. Third-party dependencies retain their own licenses.
