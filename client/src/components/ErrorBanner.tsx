import { AlertCircle, RefreshCw } from 'lucide-react';
import type { ApiClientError } from '../services/api';

export function ErrorBanner({
  error,
  onRetry,
  title = 'Unable to load environmental data',
}: {
  error: ApiClientError | { message: string; code?: string; retryable?: boolean };
  onRetry?: () => void;
  title?: string;
}) {
  return (
    <div
      role="alert"
      className="surface-card border-red-200 bg-red-50/40 p-5 text-sm text-gray-900"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
        <div className="flex-1 space-y-3">
          <div>
            <p className="font-semibold text-gray-900">{title}</p>
            <p className="mt-1 text-gray-700">{error.message}</p>
          </div>
          {onRetry && (
            <button type="button" onClick={onRetry} className="btn-primary text-xs px-3.5 py-2">
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Try Again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
