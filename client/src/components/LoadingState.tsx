import { Loader2 } from 'lucide-react';

export function SkeletonCard({ rows = 3 }: { rows?: number }) {
  return (
    <div className="surface-card p-6 animate-pulse" aria-busy="true" aria-label="Loading content">
      <div className="h-4 w-32 rounded bg-gray-200 mb-4" />
      <div className="h-8 w-24 rounded bg-gray-200 mb-4" />
      <div className="space-y-2.5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-3.5 w-full rounded bg-gray-100" />
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <SkeletonCard rows={4} />
        <SkeletonCard rows={4} />
        <SkeletonCard rows={4} />
      </div>
      <SkeletonCard rows={6} />
    </div>
  );
}

export function AIAnalyzingLoader({ message = 'Analyzing your environment...' }: { message?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="surface-card flex items-center gap-3 bg-blue-50/50 border-blue-200 px-5 py-4 text-sm text-gray-800"
    >
      <Loader2 className="h-4 w-4 animate-spin text-blue-600 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-medium text-gray-900">{message}</p>
        <p className="text-xs text-gray-600 mt-0.5">
          Grounding recommendations in latest environmental data and your routine profile.
        </p>
      </div>
    </div>
  );
}
