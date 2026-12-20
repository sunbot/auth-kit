import { initializeApp } from "firebase/app";
import { initializeAuth, inMemoryPersistence } from "firebase/auth";
import { createPlayhouseForAuth } from "./Playhouse.js";

const auth = initializeAuth(
  initializeApp({ apiKey: "local-placeholder", projectId: "demo-local" }),
  { persistence: inMemoryPersistence },
);
const Playhouse = createPlayhouseForAuth(auth);
export const app = <Playhouse />;
