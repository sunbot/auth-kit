import { AuthProvider, RequireAuth, useAuth, type AuthAdapter } from "@sunbot/auth-kit";
const fake: AuthAdapter = {
  subscribe(next) {
    next({ id: "demo", displayName: null, email: null });
    return () => {};
  },
  async signIn() {},
  async signOut() {},
};
function Screen() { return <p>{useAuth().user?.id}</p>; }
export const app = <AuthProvider adapter={fake}><RequireAuth><Screen /></RequireAuth></AuthProvider>;
