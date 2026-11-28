export function RecommendationCard({
  time,
  title,
  category,
  what,
  why,
  environmentalContext,
}: {
  time?: string;
  title: string;
  category?: string;
  what: string;
  why: string;
  environmentalContext: string;
}) {
  return (
    <article className="surface-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {time && (
            <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 tabular-nums">
              {time}
            </span>
          )}
          <h3 className="text-base font-semibold text-gray-900">{title}</h3>
        </div>
        {category && (
          <span className="rounded-full border border-gray-200 px-2.5 py-0.5 text-xs font-medium text-gray-600">
            {category}
          </span>
        )}
      </div>

      <p className="mt-3 text-sm text-gray-800 leading-relaxed">{what}</p>

      <div className="mt-4 grid grid-cols-1 gap-3 border-t border-gray-100 pt-3.5 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Why?</p>
          <p className="mt-1 text-xs text-gray-700 leading-relaxed">{why}</p>
        </div>
        <div className="rounded-lg bg-blue-50/70 px-3 py-2.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-900">
            Environmental context
          </p>
          <p className="mt-1 text-xs text-blue-950 leading-relaxed">{environmentalContext}</p>
        </div>
      </div>
    </article>
  );
}
