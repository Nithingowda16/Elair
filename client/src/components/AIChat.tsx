import { useState } from 'react';
import { Send, Loader2, Clock, RefreshCw } from 'lucide-react';
import { DataOriginBadge } from './DataOriginBadge';
import type { AssistantMessage } from '../types';

const SUGGESTED_QUESTIONS = [
  'Can I go for a run at 7 PM?',
  'Should I take my bike today?',
  'When is the best time to walk?',
  'Is today suitable for cycling?',
  'How can I improve indoor air quality?',
  'Should I keep my windows open today?',
];

export function AIChat({
  messages,
  loading,
  onSend,
  onRetryLast,
}: {
  messages: AssistantMessage[];
  loading: boolean;
  onSend: (question: string) => void;
  onRetryLast?: (question: string) => void;
}) {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    setInput('');
    onSend(trimmed);
  };

  return (
    <div className="space-y-6">
      {/* Suggested quick prompts */}
      <section aria-label="Example questions" className="surface-card p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
          Suggested questions
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => onSend(q)}
              className="rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 hover:border-blue-300 hover:bg-blue-50/50 cursor-pointer disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      {/* Ask form */}
      <form onSubmit={handleSubmit} className="surface-card p-4">
          <label htmlFor="assistant-input" className="sr-only">
            Ask Elair a question about today&apos;s air quality
          </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="assistant-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={500}
            placeholder="Ask a question grounded in today's environmental conditions..."
            className="flex-1 rounded-full border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || input.trim().length < 2}
            className="btn-primary shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Analyzing...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                Ask AI
              </>
            )}
          </button>
        </div>
      </form>

      {/* Clean structured conversation feed (no giant chat bubbles) */}
      <div className="space-y-5" aria-live="polite">
        {messages.length === 0 && !loading && (
          <div className="surface-card p-6 text-sm text-gray-600">
            Select one of the suggested questions above or type your own question to receive guidance
            grounded in current WeatherAPI readings and your routine profile.
          </div>
        )}

        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div key={msg.id} className="border-l-2 border-gray-300 pl-4 py-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">You</p>
                <p className="mt-1 text-base font-medium text-gray-900">{msg.question}</p>
              </div>
            );
          }

          if (msg.error) {
            return (
              <div key={msg.id} role="alert" className="surface-card border-red-200 bg-red-50/40 p-5 space-y-3">
                <p className="text-sm font-medium text-red-900">{msg.error}</p>
                {onRetryLast && msg.question && (
                  <button
                    type="button"
                    onClick={() => onRetryLast(msg.question!)}
                    className="btn-secondary text-xs py-1.5 px-3"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Retry Question
                  </button>
                )}
              </div>
            );
          }

          if (!msg.reply) return null;

          return (
            <article key={msg.id} className="surface-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    Elair
                  </span>
                  {msg.aiMeta && <DataOriginBadge origin="gemini" />}
                </div>
                {msg.lastUpdated && (
                  <span className="text-xs text-gray-500">Last updated: {msg.lastUpdated}</span>
                )}
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900">{msg.reply.headline}</h3>
                <p className="mt-2 text-sm text-gray-700 leading-relaxed">{msg.reply.answer}</p>
              </div>

              {/* Key metrics & suggested time */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {msg.reply.key_metrics.map((m, i) => (
                  <div key={i} className="rounded-lg border border-gray-200 px-3.5 py-2.5">
                    <p className="text-xs text-gray-500">{m.label}</p>
                    <p className="mt-0.5 text-sm font-semibold text-gray-900 tabular-nums">{m.value}</p>
                  </div>
                ))}
                <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2.5">
                  <p className="flex items-center gap-1 text-xs font-medium text-blue-900">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    Suggested time
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-blue-950">{msg.reply.suggested_time}</p>
                </div>
              </div>

              {/* Data used transparency row */}
              <div className="border-t border-gray-100 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium text-gray-700">Data used:</span>
                  {msg.reply.data_used.map((src, i) => (
                    <span
                      key={i}
                      className="rounded-md border border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] text-gray-700"
                    >
                      {src}
                    </span>
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-gray-500">{msg.reply.disclaimer}</p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
