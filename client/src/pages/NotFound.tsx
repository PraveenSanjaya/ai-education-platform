import { Link } from 'react-router-dom';
import { Card } from '../components/ui';

export default function NotFound() {
  return (
    <Card className="mx-auto max-w-md space-y-3 text-center">
      <p className="text-4xl font-bold text-indigo-700" aria-hidden="true">
        404
      </p>
      <h1 className="text-xl font-bold">Page not found</h1>
      <p className="text-sm text-slate-600">
        The page you are looking for does not exist or may have moved.
      </p>
      <div>
        <Link
          to="/"
          className="inline-block rounded bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Back to home
        </Link>
      </div>
    </Card>
  );
}
