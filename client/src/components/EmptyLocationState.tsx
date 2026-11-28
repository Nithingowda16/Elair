import { MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

export function EmptyLocationState({
  title = 'No location selected',
  description = 'Choose a location to see current air-quality conditions and personalized guidance.',
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="surface-card mx-auto max-w-lg p-8 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
        <MapPin className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      <p className="mt-2 text-sm text-gray-600">{description}</p>
      <div className="mt-6">
        <Link to="/setup" className="btn-primary">
          Select Location
        </Link>
      </div>
    </div>
  );
}
