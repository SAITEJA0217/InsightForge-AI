import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
import { getServerSession } from '@/lib/auth/session';
import { getLeadsForUser } from '@/lib/db/leads';
import { appendChatMessages, clearChatHistory, getChatHistory } from '@/lib/db/chats';
import { buildAnalyticsSnapshot } from '@/lib/analytics/data';
import { generateAssistantResponse } from '@/lib/gemini-assistant';
import { checkDistributedRateLimit } from '@/lib/security/rate-limit';
import { assistantMessageSchema } from '@/lib/validations';
import { ChatMessage } from '@/types';

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const history = await getChatHistory(session.uid);
  return NextResponse.json({ success: true, messages: history });
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const rate = await checkDistributedRateLimit(`assistant:${session.uid}`, 30, 60_000);
  const rateHeaders = {
    'X-RateLimit-Limit': '30',
    'X-RateLimit-Remaining': String(rate.remaining),
    'X-RateLimit-Reset': String(Math.ceil(rate.resetAt / 1000)),
  };
  if (!rate.allowed) {
    const retryAfter = Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      { success: false, error: 'Too many assistant requests. Please try again shortly.' },
      {
        status: 429,
        headers: {
          ...rateHeaders,
          'Retry-After': String(retryAfter),
        },
      }
    );
  }

  try {
    const body = await request.json();
    const parsed = assistantMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const [leads, history] = await Promise.all([
      getLeadsForUser(session.uid, session.authMode === 'demo'),
      getChatHistory(session.uid),
    ]);
    const analytics = buildAnalyticsSnapshot('30d', leads);

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: parsed.data.message,
      timestamp: new Date().toISOString(),
    };

    const reply = await generateAssistantResponse({
      message: parsed.data.message,
      includeContext: parsed.data.includeContext,
      context: {
        userName: session.displayName,
        leads,
        analytics,
        history,
      },
    });

    const assistantMsg: ChatMessage = {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      content: reply.content,
      timestamp: new Date().toISOString(),
      source: reply.source,
    };

    const updatedHistory = await appendChatMessages(session.uid, [userMsg, assistantMsg]);

    if (parsed.data.stream) {
      const encoder = new TextEncoder();
      const words = reply.content.split(/(\s+)/);
      const stream = new ReadableStream({
        async start(controller) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ type: 'meta', source: reply.source, id: assistantMsg.id })}\n\n`
            )
          );
          for (const chunk of words) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: 'delta', text: chunk })}\n\n`)
            );
          }
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'done', message: assistantMsg })}\n\n`)
          );
          controller.close();
        },
      });

      return new Response(stream, {
        headers: {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
        },
      });
    }

    return NextResponse.json({
      success: true,
      reply: assistantMsg,
      messages: updatedHistory,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Assistant request failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  await clearChatHistory(session.uid);
  return NextResponse.json({ success: true });
}
