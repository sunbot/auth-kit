# Changelog

## 0.3.0 · 2026-12-20

- Distribute the source and prebuilt archive on the [v0.3.0 branch](https://github.com/sunbot/auth-kit/tree/v0.3.0) under the [MIT License](LICENSE). Keep npm registry publication disabled.
- Extend the optional Firebase peer from `^12.0.0` to `^12.0.0 || 13.5.1`. The React peer range, runtime API, adapter implementation and core-only installation remain unchanged.
- Use Firebase 13.5.1 for development. Its Auth dependency requires Node 24.12 or newer.
- Add `npm run test:compat` for type checks and source tests on 12.19.0 and 13.5.1, plus strict installs and render checks for both SDKs and a core-only consumer.
- Include the Playhouse example in the archive. It accepts an existing host-managed Auth instance or starts from a new Firebase configuration.

## 0.2.0

- Introduced the provider-neutral React session core and optional Firebase 12 Google popup adapter.
