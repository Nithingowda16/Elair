import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { SignOutConfirmModal } from '../SignOutConfirmModal';
import { ErrorBanner } from '../ErrorBanner';
import { AIAnalyzingLoader, DashboardSkeleton, SkeletonCard } from '../LoadingState';
import { EmptyLocationState } from '../EmptyLocationState';
import { RoutineConfigCard } from '../RoutineConfigCard';

describe('Core UI components (SSR markup & accessibility)', () => {
  it('SignOutConfirmModal renders nothing when closed and renders accessible dialog when open', () => {
    const closedHtml = renderToStaticMarkup(
      <SignOutConfirmModal isOpen={false} onStay={() => {}} onConfirmSignOut={() => {}} />
    );
    expect(closedHtml).toBe('');

    const openHtml = renderToStaticMarkup(
      <SignOutConfirmModal isOpen={true} onStay={() => {}} onConfirmSignOut={() => {}} />
    );
    expect(openHtml).toContain('role="dialog"');
    expect(openHtml).toContain('aria-modal="true"');
    expect(openHtml).toContain('Please don&#x27;t leave me alone,');
    expect(openHtml).toContain('come back soon Baby');
    expect(openHtml).toContain('Stay With Elair');
    expect(openHtml).toContain('Sign Out Anyway');
  });

  it('ErrorBanner renders alert role, message, and optional retry button', () => {
    const withoutRetry = renderToStaticMarkup(
      <ErrorBanner error={{ message: 'Database unavailable' }} title="Custom Error" />
    );
    expect(withoutRetry).toContain('role="alert"');
    expect(withoutRetry).toContain('Custom Error');
    expect(withoutRetry).toContain('Database unavailable');
    expect(withoutRetry).not.toContain('Try Again');

    const withRetry = renderToStaticMarkup(
      <ErrorBanner error={{ message: 'Timed out' }} onRetry={() => {}} />
    );
    expect(withRetry).toContain('Try Again');
  });

  it('LoadingState components expose aria-busy and status live region attributes', () => {
    const skeletonHtml = renderToStaticMarkup(<SkeletonCard rows={2} />);
    expect(skeletonHtml).toContain('aria-busy="true"');

    const dashboardHtml = renderToStaticMarkup(<DashboardSkeleton />);
    expect(dashboardHtml).toContain('aria-label="Loading dashboard"');

    const aiLoaderHtml = renderToStaticMarkup(
      <AIAnalyzingLoader message="Generating personalized plan..." />
    );
    expect(aiLoaderHtml).toContain('role="status"');
    expect(aiLoaderHtml).toContain('aria-live="polite"');
    expect(aiLoaderHtml).toContain('Generating personalized plan...');
  });

  it('EmptyLocationState links to /setup and renders custom title/description', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <EmptyLocationState title="Pick a city" description="Choose your neighborhood." />
      </MemoryRouter>
    );
    expect(html).toContain('Pick a city');
    expect(html).toContain('Choose your neighborhood.');
    expect(html).toContain('href="/setup"');
    expect(html).toContain('Select Location');
  });

  it('RoutineConfigCard renders baseline and recommended controls with accessible labels', () => {
    const html = renderToStaticMarkup(
      <RoutineConfigCard
        idPrefix="curr"
        title="Current Routine"
        badgeText="Baseline"
        variant="baseline"
        routine={{
          transport: 'Motorcycle',
          exerciseLocation: 'Outdoors',
          outdoorMinutes: 90,
          windowVentilation: 'Open during peak hours',
        }}
        onChange={() => {}}
      />
    );
    expect(html).toContain('Current Routine');
    expect(html).toContain('Baseline');
    expect(html).toContain('90 min');
    expect(html).toContain('id="curr-transport"');
    expect(html).toContain('id="curr-minutes"');
    expect(html).toContain('id="curr-vent"');
  });
});
