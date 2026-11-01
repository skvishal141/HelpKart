export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-campus-800" role="status" aria-live="polite">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-campus-500 border-t-transparent" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
