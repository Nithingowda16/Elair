export function ImpactComparison({
  current,
  recommended,
}: {
  current: {
    exposureIndex: number;
    exposureLevel: string;
    emissionScore: number;
    emissionLevel: string;
    outdoorMinutes: number;
  };
  recommended: {
    exposureIndex: number;
    exposureLevel: string;
    emissionScore: number;
    emissionLevel: string;
    outdoorMinutes: number;
  };
}) {
  const maxExposure = Math.max(100, current.exposureIndex, recommended.exposureIndex);
  const maxMinutes = Math.max(60, current.outdoorMinutes, recommended.outdoorMinutes);

  const relativeReduction =
    current.exposureIndex > 0
      ? Math.round(((current.exposureIndex - recommended.exposureIndex) / current.exposureIndex) * 100)
      : 0;

  const rows = [
    {
      label: 'Estimated relative pollution exposure',
      currentText: `${current.exposureIndex} index (${current.exposureLevel})`,
      recommendedText: `${recommended.exposureIndex} index (${recommended.exposureLevel})`,
      currentPct: Math.min(100, Math.round((current.exposureIndex / maxExposure) * 100)),
      recommendedPct: Math.min(100, Math.round((recommended.exposureIndex / maxExposure) * 100)),
      note:
        relativeReduction > 0
          ? `Estimated ~${relativeReduction}% lower relative exposure score`
          : 'Relative score reflects current settings',
    },
    {
      label: 'Estimated transport emissions score',
      currentText: `${current.emissionScore}/100 (${current.emissionLevel})`,
      recommendedText: `${recommended.emissionScore}/100 (${recommended.emissionLevel})`,
      currentPct: Math.max(4, current.emissionScore),
      recommendedPct: Math.max(4, recommended.emissionScore),
      note: 'Based on typical per-passenger tailpipe output for chosen mode',
    },
    {
      label: 'Time spent outdoors',
      currentText: `${current.outdoorMinutes} min/day`,
      recommendedText: `${recommended.outdoorMinutes} min/day`,
      currentPct: Math.min(100, Math.round((current.outdoorMinutes / maxMinutes) * 100)),
      recommendedPct: Math.min(100, Math.round((recommended.outdoorMinutes / maxMinutes) * 100)),
      note: 'Shifting peak outdoor exertion indoors lowers direct inhalation volume',
    },
  ];

  return (
    <section aria-labelledby="comparison-metrics-heading" className="surface-card p-6 space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="comparison-metrics-heading" className="text-base font-semibold text-gray-900">
          Estimated Relative Comparison
        </h2>
        <span className="text-xs text-gray-500">
          Application estimate based on WeatherAPI &amp; activity inputs
        </span>
      </div>

      <div className="space-y-6">
        {rows.map((row) => (
          <div key={row.label} className="space-y-2.5 border-b border-gray-100 pb-5 last:border-none last:pb-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-gray-900">{row.label}</p>
              <p className="text-xs text-gray-500">{row.note}</p>
            </div>

            <div className="space-y-2">
              {/* Current */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-600">Current Routine</span>
                  <span className="font-semibold text-gray-900 tabular-nums">{row.currentText}</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-orange-500 transition-all duration-300"
                    style={{ width: `${row.currentPct}%` }}
                  />
                </div>
              </div>

              {/* Recommended */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-blue-700 font-medium">AI Recommended Routine</span>
                  <span className="font-semibold text-blue-700 tabular-nums">{row.recommendedText}</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-300"
                    style={{ width: `${row.recommendedPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
