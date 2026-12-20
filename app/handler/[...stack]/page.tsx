import { StackHandler, StackProvider, StackTheme } from "@stackframe/stack";
import { stackClientApp } from "@/stack/client";

export default function Handler() {
  return (
    <StackProvider app={stackClientApp}>
      <StackTheme>
        <StackHandler fullPage />
      </StackTheme>
    </StackProvider>
  );
}
