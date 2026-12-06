import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <div className="py-24 text-center">
      <p className="font-serif text-5xl italic">Pagina non trovata</p>
      <p className="mt-3 text-ink-2">This page does not exist.</p>
      <Link to="/" className="link mt-6 inline-block">
        Back to the dashboard
      </Link>
    </div>
  );
}
