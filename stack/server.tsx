import "server-only";

import { StackServerApp } from "../node_modules/@stackframe/stack/dist/esm/lib/stack-app/apps/interfaces/server-app.js";
import { stackClientApp } from "./client";

export const stackServerApp = new StackServerApp({
  inheritsFrom: stackClientApp,
});
