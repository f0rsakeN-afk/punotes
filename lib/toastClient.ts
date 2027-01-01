import type { ReactElement } from "react";

type ToastOptions = { duration?: number };
type ToastModule = typeof import("react-hot-toast");

let toastModulePromise: Promise<ToastModule> | null = null;

function loadToastModule() {
  if (!toastModulePromise) {
    toastModulePromise = import("react-hot-toast").catch((error) => {
      toastModulePromise = null;
      throw error;
    });
  }
  return toastModulePromise;
}

function showToast(
  kind: "success" | "error",
  message: ReactElement | string,
  options?: ToastOptions
) {
  void loadToastModule()
    .then(({ toast }) => {
      toast[kind](message, options);
    })
    .catch(() => {});
}

export function showSuccessToast(
  message: ReactElement | string,
  options?: ToastOptions
) {
  showToast("success", message, options);
}

export function showErrorToast(
  message: ReactElement | string,
  options?: ToastOptions
) {
  showToast("error", message, options);
}
