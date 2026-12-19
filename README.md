# @sunbot/auth-kit 0.1.0

ESM components for React 18.2 or 19 and modular Firebase Web SDK 12. Each product owns its project, accounts, data and permissions. The kit provides Google popup sign-in and follows the app's Firebase session. It stores no separate credentials. The source and versioned tarball are public on GitHub. The package has private set to true to prevent accidental registry publication.

## Install in a React app

Run this in each consuming app with React and React DOM installed.

```sh
npm install firebase@12 https://raw.githubusercontent.com/sunbot/auth-kit/v0.1.0/sunbot-auth-kit-0.1.0.tgz
```

If Firebase 12 is already installed, omit firebase@12. Commit the resulting lockfile. Each app can upgrade independently by installing the URL for a newer version. The tarball includes JavaScript and TypeScript declarations. No registry account or local kit build is required.

## Build from source

Use Node 24 and npm 11 in the source folder.

```sh
npm ci
npm run typecheck
npm test
npm pack
```

You can also copy sunbot-auth-kit-0.1.0.tgz to the consuming app and run `npm install firebase@12 ./sunbot-auth-kit-0.1.0.tgz`.

## Playhouse example

1. Use Playhouse's own Firebase project and registered web app. Copy its web configuration from Project settings into the app's config module. Never ship service account credentials. Enable Google in Authentication → Sign-in method, choose the support email and save. Check Authentication → Settings → Authorized domains for each permitted host, including localhost if needed for development. [Firebase Google setup](https://firebase.google.com/docs/auth/web/google-signin)
2. Copy examples/Playhouse.tsx into the app. Mount it from the browser entry point with the app's own config and root element.

```tsx
import { createRoot } from "react-dom/client";
import { createPlayhouse } from "./Playhouse";
import { firebaseConfig } from "./firebaseConfig";

const Playhouse = createPlayhouse(firebaseConfig);
createRoot(document.getElementById("root")!).render(<Playhouse />);
```

3. If the host already initializes Firebase, reuse its Auth instead of initializing again. Place the provider above the protected routes. The fallback can render the app's own login page or router redirect.

```tsx
import { AuthProvider, GoogleSignInButton, RequireAuth, SignOutButton } from "@sunbot/auth-kit";

<AuthProvider auth={auth}>
  <RequireAuth loading={<p>Checking session…</p>} fallback={<GoogleSignInButton />}>
    <Dashboard />
    <SignOutButton />
  </RequireAuth>
</AuthProvider>
```

## Session contract

- RequireAuth hides children until Firebase reports a user. Loading defaults to blank and signed-out fallback defaults to GoogleSignInButton. Changing the Auth instance remounts the subtree. Keep the instance stable.
- useAuth() exposes ready, user (Firebase User or null), pending ("signIn", "signOut" or null), error (friendly text or null), signInWithGoogle() and signOut(). Call sign-in directly from a click to allow the popup. Actions ignore duplicate or inapplicable calls and resolve even on handled errors. Read error for failures and use the observed user for navigation. Both buttons accept className and show errors automatically.
- The host controls [Firebase persistence](https://firebase.google.com/docs/auth/web/auth-state-persistence). The provider subscribes on mount and unsubscribes on cleanup. It accepts any authenticated user from the supplied instance. Configure allowed providers and enforce membership in the host.
- **The client guard only controls rendering.** Enforce access independently with [Firebase Security Rules](https://firebase.google.com/docs/rules) and verify [ID tokens](https://firebase.google.com/docs/auth/admin/verify-id-tokens) and resource permissions on your server. Keep privileged data out of public bundles and unauthenticated responses.

## Verification

Tests import the built entry point in jsdom. One uses the real SDK with empty memory persistence. Others simulate the observer and popup and sign-out results. No live Google account, Auth Emulator, real browser, mobile popup, or deployed Playhouse integration was tested.

Before rollout, use an approved development project and test account. Check the sign-in prompt, popup cancellation and retry, successful sign-in, refresh with the chosen persistence, sign-out and direct access to a protected route. Confirm the backend rejects unauthenticated and unauthorized requests. Test target browsers with popup blocking enabled. This version has no redirect flow.
