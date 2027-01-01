import type { ComponentProps } from "react";
import { StackHandler, StackProvider, StackTheme } from "@stackframe/stack";
import { stackClientApp } from "@/stack/client";

export default function Handler() {
  return (
    <StackProvider
      app={
        stackClientApp as unknown as ComponentProps<typeof StackProvider>["app"]
      }
    >
      <StackTheme>
        <StackHandler fullPage />
      </StackTheme>
    </StackProvider>
  );
}
