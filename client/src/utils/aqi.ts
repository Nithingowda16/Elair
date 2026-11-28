import type { AqiTier } from '../types';

export interface AqiVisualTokens {
  label: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  barColor: string;
  dotColor: string;
  levelNumber: number;
}

export function getAqiVisuals(tier: AqiTier, category?: string): AqiVisualTokens {
  switch (tier) {
    case 'good':
      return {
        label: category || 'Good',
        badgeBg: 'bg-green-50',
        badgeText: 'text-green-800',
        badgeBorder: 'border-green-200',
        barColor: '#16A34A',
        dotColor: 'bg-green-600',
        levelNumber: 1,
      };
    case 'moderate':
      return {
        label: category || 'Moderate',
        badgeBg: 'bg-amber-50',
        badgeText: 'text-amber-800',
        badgeBorder: 'border-amber-200',
        barColor: '#D97706',
        dotColor: 'bg-amber-500',
        levelNumber: 2,
      };
    case 'poor':
      return {
        label: category || 'Poor',
        badgeBg: 'bg-orange-50',
        badgeText: 'text-orange-800',
        badgeBorder: 'border-orange-200',
        barColor: '#EA580C',
        dotColor: 'bg-orange-600',
        levelNumber: 3,
      };
    case 'unhealthy':
      return {
        label: category || 'Unhealthy',
        badgeBg: 'bg-red-50',
        badgeText: 'text-red-800',
        badgeBorder: 'border-red-200',
        barColor: '#DC2626',
        dotColor: 'bg-red-600',
        levelNumber: 4,
      };
    case 'very_unhealthy':
      return {
        label: category || 'Very Unhealthy',
        badgeBg: 'bg-rose-50',
        badgeText: 'text-rose-900',
        badgeBorder: 'border-rose-300',
        barColor: '#991B1B',
        dotColor: 'bg-rose-800',
        levelNumber: 5,
      };
    default:
      return {
        label: category || 'Unavailable',
        badgeBg: 'bg-gray-50',
        badgeText: 'text-gray-700',
        badgeBorder: 'border-gray-200',
        barColor: '#9CA3AF',
        dotColor: 'bg-gray-400',
        levelNumber: 0,
      };
  }
}

export function formatTemp(tempC: number | null | undefined, unit: 'C' | 'F'): string {
  if (tempC === null || tempC === undefined || Number.isNaN(tempC)) return '—';
  if (unit === 'F') {
    return `${Math.round((tempC * 9) / 5 + 32)}°F`;
  }
  return `${Math.round(tempC)}°C`;
}

export function formatForecastDate(isoDate: string, idx: number): string {
  if (idx === 0) return 'Today';
  if (idx === 1) return 'Tomorrow';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}
