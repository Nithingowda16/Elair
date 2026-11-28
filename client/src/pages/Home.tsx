import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Wind,
  CalendarClock,
  Home as HomeIcon,
  TrainFront,
  Clock,
  MessageSquare,
  ChevronDown,
} from 'lucide-react';
import { useAirAware } from '../context/AirAwareContext';

const HOW_IT_WORKS = [
  {
    step: '1',
    title: 'Know your environment',
    description:
      'Connect your city or current location to view local air quality, pollutant breakdown, hourly windows, and weather alerts.',
  },
  {
    step: '2',
    title: 'Tell us about your routine',
    description:
      'Share your age group, commute mode, daily activities, and preferred outdoor windows in under a minute.',
  },
  {
    step: '3',
    title: 'Get your personalized plan',
    description:
      'Receive clear recommendations for outdoor timing, commute alternatives, and indoor air quality tailored to your day.',
  },
];

const CAPABILITIES = [
  {
    icon: Wind,
    title: 'Air-quality analysis',
    description: 'Inspect AQI, PM2.5, PM10, NO₂, O₃, and hourly dispersion windows in one clear view.',
    to: '/dashboard',
    ctaLabel: 'View Dashboard',
  },
  {
    icon: CalendarClock,
    title: 'Personalized daily routines',
    description: 'Receive time-stamped recommendations with clear explanations and local context.',
    to: '/daily-plan',
    ctaLabel: 'Open Daily Plan',
  },
  {
    icon: HomeIcon,
    title: 'Indoor air-quality guidance',
    description: 'Know when to ventilate and when to limit outdoor air infiltration based on hourly changes.',
    to: '/daily-plan',
    ctaLabel: 'See Indoor Tips',
  },
  {
    icon: TrainFront,
    title: 'Sustainable travel suggestions',
    description: 'Compare single-occupancy commutes with metro, bus, carpool, or lower-emission alternatives.',
    to: '/impact',
    ctaLabel: 'Compare Routines',
  },
  {
    icon: Clock,
    title: 'Pollution-aware activity timing',
    description: 'Spot cleaner daytime windows for walks, runs, and family errands across a 3-day outlook.',
    to: '/forecast',
    ctaLabel: 'Check 3-Day Forecast',
  },
  {
    icon: MessageSquare,
    title: 'Conversational assistance',
    description: 'Ask practical questions grounded directly in current conditions and your routine.',
    to: '/assistant',
    ctaLabel: 'Ask Elair',
  },
];

export function Home() {
  const { user } = useAirAware();
  const [activeCard, setActiveCard] = useState<string | null>(null);

  return (
    <div className="bg-white">
      {/* Hero with subtle zooming nature background */}
      <section className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden bg-white px-4 py-12 sm:px-6">
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
          <img
            src="/elair-hero-nature.jpg"
            alt=""
            aria-hidden="true"
            className="hero-nature-zoom h-full w-full max-w-5xl object-contain opacity-85 mix-blend-multiply select-none"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-white/70 via-white/55 to-white/85" />
        </div>

        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-5xl leading-tight">
            Understand your air. Change your routine. Breathe smarter.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base font-medium text-gray-700 leading-relaxed sm:text-lg">
            Your urban air-quality assistant that turns local environmental conditions into
            practical daily decisions.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to={user ? '/setup' : '/register'} className="btn-primary">
              Get Started
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/dashboard" className="btn-secondary">
              Explore Dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section aria-labelledby="how-it-works-heading" className="border-t border-gray-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 id="how-it-works-heading" className="text-2xl font-bold tracking-tight text-gray-900">
              How It Works
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              Turn local air-quality conditions into practical daily choices in three simple steps.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="surface-card p-6">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-sm font-bold text-blue-700">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-semibold text-gray-900">{item.title}</h3>
                <p className="mt-2 text-sm text-gray-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What Elair Can Do (Hover / Tap Dropdown Cards) */}
      <section aria-labelledby="capabilities-heading" className="border-t border-gray-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h2 id="capabilities-heading" className="text-2xl font-bold tracking-tight text-gray-900">
                What Elair Can Do
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                Hover or tap any capability below to explore how Elair guides your day.
              </p>
            </div>
            <Link to={user ? '/setup' : '/register'} className="btn-primary self-start sm:self-auto">
              Start Personalizing
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              const isOpen = activeCard === cap.title;
              return (
                <div
                  key={cap.title}
                  onMouseEnter={() => setActiveCard(cap.title)}
                  onMouseLeave={() => setActiveCard((curr) => (curr === cap.title ? null : curr))}
                  className={`surface-card transition-all duration-200 ${
                    isOpen ? 'border-blue-300 bg-blue-50/25 shadow-sm' : 'hover:border-blue-200'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setActiveCard((curr) => (curr === cap.title ? null : cap.title))}
                    onFocus={() => setActiveCard(cap.title)}
                    className="flex w-full items-center justify-between gap-3 p-5 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                          isOpen ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-600'
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <h3 className="text-base font-semibold text-gray-900">{cap.title}</h3>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-gray-400 transition-transform duration-300 ${
                        isOpen ? 'rotate-180 text-blue-600' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {/* Smooth dropdown reveal */}
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="border-t border-gray-100 px-5 pt-3 pb-5 space-y-3">
                        <p className="text-sm text-gray-600 leading-relaxed">{cap.description}</p>
                        <Link
                          to={cap.to}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                          {cap.ctaLabel}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
