# @sunbot/auth-kit 0.2.0

Reusable library for React 18.2 or 19 (ES modules). The UI reads a small session interface. Only the optional Firebase entry point imports the Firebase SDK. This package includes one production adapter, for Google popup sign-in with Firebase Web SDK 12.

## Install from GitHub

In a project with React and React DOM installed, run

```sh
npm install https://raw.githubusercontent.com/sunbot/auth-kit/v0.2.0/sunbot-auth-kit-0.2.0.tgz
```

For the Google adapter, also run `npm install firebase@12` if Firebase 12 is missing. Commit your lockfile to pin the downloaded package. The public [v0.2.0 branch](https://github.com/sunbot/auth-kit/tree/v0.2.0) contains the source and built tarball. No kit build or registry account is required. The package's private flag prevents accidental npm registry publication.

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

Reuse an existing Auth instance if already initialized. Create the adapter once outside rendering. In examples/Playhouse.tsx, call createPlayhouse(firebaseConfig) once and mount the returned component. The host controls persistence. This adapter launches a browser popup directly from a click. Test popup restrictions on target browsers. No mobile redirect or native flow is included.

## Migrating from 0.1.0

Version 0.2.0 changes the API. Run the [GitHub install command above](#install-from-github) to replace the v0.1.0 dependency, then update the integration below. Apps still using the v0.1.0 URL keep their existing API.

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

With Node 24 and npm 11 run `npm ci`, `npm run typecheck`, `npm test`, then `npm pack`. Run `bash smoke/check.sh` after packing to install the tarball in two fresh temporary apps. Tests exercise the built exports, fake sessions, mocked Google actions and real Firebase initialization with empty memory persistence. No live Google, emulator, mobile browser or deployed integration was exercised. Before rollout, check cancellation, popup blocking, sign-in, refresh, sign-out, protected navigation and denied backend access in an approved test environment.
