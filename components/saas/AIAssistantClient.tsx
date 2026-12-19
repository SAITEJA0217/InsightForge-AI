'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Bot, Send, Trash2, Sparkles, User, Loader2, Cpu, AlertTriangle } from 'lucide-react';
import { ChatMessage } from '@/types';
import { useToast } from '@/hooks/useToast';
import { cn } from '@/utils/cn';

const SUGGESTED_PROMPTS = [
  'Summarize my recent lead audits and top AI readiness scores',
  'Which acquisition channel has the highest conversion rate?',
  'Draft a 3-step follow-up strategy for our latest audited company',
  'What quick-win AI automations should we prioritize this quarter?',
];

export default function AIAssistantClient() {
  const { error: showError, success } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [includeContext, setIncludeContext] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const msgSeqRef = useRef(0);

  useEffect(() => {
    async function loadHistory() {
      try {
        const res = await fetch('/api/assistant', { cache: 'no-store' });
        const data = await res.json();
        if (res.ok && data.success) {
          setMessages((prev) => (prev.length === 0 ? data.messages || [] : prev));
        }
      } catch {
        setChatError('Unable to load conversation history.');
      } finally {
        setLoadingHistory(false);
      }
    }
    loadHistory();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || sending) return;

    setChatError('');
    if (!textToSend) setInput('');
    setSending(true);

    msgSeqRef.current += 1;
    const seq = msgSeqRef.current;
    const optimisticUser: ChatMessage = {
      id: `temp-u-${seq}`,
      role: 'user',
      content,
      timestamp: '',
    };
    const tempAssistantId = `temp-a-${seq}`;
    const optimisticAssistant: ChatMessage = {
      id: tempAssistantId,
      role: 'assistant',
      content: '',
      timestamp: '',
    };

    setMessages((prev) => [...prev, optimisticUser, optimisticAssistant]);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          includeContext,
          stream: true,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to get AI response');
      }

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('text/event-stream') && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split('\n\n');
          buffer = events.pop() || '';

          for (const evt of events) {
            const line = evt.trim();
            if (!line.startsWith('data: ')) continue;
            const payload = JSON.parse(line.slice(6)) as {
              type: 'meta' | 'delta' | 'done';
              source?: 'gemini' | 'fallback';
              text?: string;
              message?: ChatMessage;
            };

            if (payload.type === 'meta' && payload.source) {
              setMessages((prev) =>
                prev.map((m) => (m.id === tempAssistantId ? { ...m, source: payload.source } : m))
              );
            } else if (payload.type === 'delta' && payload.text) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === tempAssistantId ? { ...m, content: m.content + payload.text } : m
                )
              );
            } else if (payload.type === 'done' && payload.message) {
              setMessages((prev) =>
                prev.map((m) => (m.id === tempAssistantId ? payload.message! : m))
              );
            }
          }
        }
      } else {
        const data = await res.json();
        if (data.reply) {
          setMessages((prev) =>
            prev.map((m) => (m.id === tempAssistantId ? data.reply : m))
          );
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Assistant request failed';
      setChatError(msg);
      showError('Assistant Error', msg);
      setMessages((prev) => prev.filter((m) => m.id !== tempAssistantId));
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    try {
      await fetch('/api/assistant', { method: 'DELETE' });
      setMessages([]);
      success('Conversation Cleared', 'Chat history has been reset.');
    } catch {
      showError('Clear Failed', 'Unable to clear chat history.');
    }
  };

  return (
    <div className="space-y-6 h-[calc(100vh-9rem)] flex flex-col">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Bot className="w-7 h-7 text-sky-400" />
            <span>AI Strategy Assistant</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Ask questions about your lead audits, conversion funnels, and growth roadmap.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeContext}
              onChange={(e) => setIncludeContext(e.target.checked)}
              className="accent-sky-500"
            />
            <span>Include Dashboard Context</span>
          </label>
          <button
            type="button"
            onClick={handleClear}
            disabled={messages.length === 0 || sending}
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-rose-500/40 text-xs font-semibold text-slate-300 hover:text-rose-300 inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Suggested Prompts */}
      <div className="flex flex-wrap gap-2 shrink-0">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => sendMessage(prompt)}
            className="px-3 py-1.5 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-sky-500/40 text-xs text-slate-300 hover:text-white transition-all disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {chatError && (
        <div role="alert" className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2 shrink-0">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{chatError}</span>
        </div>
      )}

      {/* Messages Box */}
      <div className="flex-1 min-h-0 rounded-2xl bg-slate-900/50 border border-slate-800/80 p-4 sm:p-6 overflow-y-auto custom-scrollbar space-y-4">
        {loadingHistory ? (
          <div className="h-full flex items-center justify-center text-slate-400 gap-2 text-sm">
            <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
            <span>Loading conversation history...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
              <Sparkles className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-white">Start an AI Strategy Session</h2>
            <p className="text-xs text-slate-400">
              Select a suggested prompt above or ask anything about your workspace audits, SaaS KPIs, or growth strategy.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                'flex items-start gap-3',
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              )}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 shrink-0 mt-1">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={cn(
                  'max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap',
                  msg.role === 'user'
                    ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white'
                    : 'bg-slate-950 border border-slate-800 text-slate-200'
                )}
              >
                {msg.role === 'assistant' && msg.source && (
                  <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider">
                    <Cpu className="w-3 h-3" />
                    <span className={msg.source === 'gemini' ? 'text-emerald-400' : 'text-amber-400'}>
                      {msg.source === 'gemini' ? 'Gemini AI Output' : 'Local Fallback Output'}
                    </span>
                  </div>
                )}
                {msg.content || (sending ? 'Thinking...' : '')}
              </div>

              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300 shrink-0 mt-1">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex items-center gap-3 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask InsightForge AI about your metrics or lead audits..."
          aria-label="AI Assistant prompt"
          disabled={sending}
          className="flex-1 px-4 py-3.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500 disabled:opacity-60"
        />
        <button
          type="submit"
          aria-label="Send message"
          disabled={sending || !input.trim()}
          className="px-5 py-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-semibold text-sm inline-flex items-center gap-2 disabled:opacity-50 transition-all"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
