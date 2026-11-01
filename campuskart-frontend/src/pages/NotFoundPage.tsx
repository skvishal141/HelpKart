import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4">
      <h1 className="font-display text-4xl">Page not found</h1>
      <p className="mt-3 text-sm text-ink-500">That route is not part of CampusKart.</p>
      <Link to="/" className="mt-6 w-fit rounded-full bg-ink-900 px-4 py-2 text-sm font-semibold text-white">
        Back home
      </Link>
    </div>
  );
}
