import React from 'react';
import AIAssistantClient from '@/components/saas/AIAssistantClient';

export const metadata = {
  title: 'AI Assistant | InsightForge AI',
  description: 'Interactive Gemini AI Strategy Assistant with workspace context and conversation history.',
};

export default function AIAssistantPage() {
  return <AIAssistantClient />;
}
