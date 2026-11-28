import { Sparkles, Database } from 'lucide-react';

export function DataOriginBadge({
  origin,
  detail,
}: {
  origin: 'weather' | 'gemini';
  detail?: string;
}) {
  if (origin === 'weather') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-xs font-medium text-gray-700">
        <Database className="h-3 w-3 text-gray-500" aria-hidden="true" />
        {detail || 'Environmental Data · WeatherAPI'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
      <Sparkles className="h-3 w-3 text-blue-600" aria-hidden="true" />
      {detail || 'AI Guidance · Google Gemini'}
    </span>
  );
}
