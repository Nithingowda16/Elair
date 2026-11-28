import { useEffect, useState } from 'react';
import { useAirAware } from '../context/AirAwareContext';
import { EmptyLocationState } from '../components/EmptyLocationState';
import { AIChat } from '../components/AIChat';
import { DataOriginBadge } from '../components/DataOriginBadge';
import { AIAnalyzingLoader } from '../components/LoadingState';
import { ApiClientError, askAssistantApi, fetchChatHistoryApi } from '../services/api';
import type { AssistantMessage } from '../types';

export function Assistant() {
  const { location, profile, envData } = useAirAware();
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetchChatHistoryApi()
      .then((res) => {
        if (!mounted || !res.history.length) return;
        const hydrated: AssistantMessage[] = [];
        for (const item of res.history) {
          hydrated.push({
            id: `${item.id}-u`,
            role: 'user',
            question: item.question,
          });
          hydrated.push({
            id: item.id,
            role: 'assistant',
            question: item.question,
            reply: item.reply,
            aiMeta: { mode: 'gemini', model: item.model, generatedAt: item.createdAt },
            lastUpdated: item.lastUpdated,
          });
        }
        setMessages(hydrated);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  if (!location) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <EmptyLocationState description="Select a location so Elair can answer your questions using local environmental data." />
      </div>
    );
  }

  const handleSend = async (question: string) => {
    const userMsg: AssistantMessage = {
      id: `${Date.now()}-u`,
      role: 'user',
      question,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setLoading(true);

    try {
      const res = await askAssistantApi(location, profile, question, messages);
      const aiMsg: AssistantMessage = {
        id: res.id || `${Date.now()}-a`,
        role: 'assistant',
        question,
        reply: res.reply,
        aiMeta: res.aiMeta,
        lastUpdated: res.weatherMeta.lastUpdated,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to retrieve an assistant response right now. Please try again.';
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-err`,
          role: 'assistant',
          question,
          error: msg,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Ask Elair
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Ask practical questions about outdoor exercise, commuting, or indoor air for{' '}
            <strong className="font-medium text-gray-900">
              {envData?.location.displayName || location.label}
            </strong>
            .
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {envData && (
            <DataOriginBadge
              origin="weather"
              detail={`AQI ${envData.current.aqi ?? 'N/A'} · ${envData.current.category}`}
            />
          )}
        </div>
      </div>

      {loading && <AIAnalyzingLoader message="Analyzing your environment..." />}

      <AIChat
        messages={messages}
        loading={loading}
        onSend={(q) => void handleSend(q)}
        onRetryLast={(q) => void handleSend(q)}
      />
    </div>
  );
}
