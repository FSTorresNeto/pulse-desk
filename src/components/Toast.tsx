export type ToastState = {
  message: string;
  tone: "success" | "error";
} | null;

export function Toast({ toast }: { toast: ToastState }) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-4 right-4 z-50 rounded-lg border px-4 py-3 text-sm shadow-xl ${
        toast.tone === "success"
          ? "border-emerald-700 bg-emerald-950 text-emerald-200"
          : "border-red-700 bg-red-950 text-red-200"
      }`}
    >
      {toast.message}
    </div>
  );
}
