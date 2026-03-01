import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import ChatInput from '../components/ChatInput';
import ChatMessage from '../components/ChatMessage';
import { runTool, type ToolResult } from '../lib/tools';
import type { YouTubeVideo } from '../types';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  toolResults?: ToolResult[];
}

const getFirstGreeting = (firstName: string): string => {
  return `Hi ${firstName}! I'm your YouTube analyze assistant. You can drop a JSON file with channel data here or ask me to plot metrics, play videos, compute stats, or generate images. What would you like to do?`;
};

export default function Chat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [jsonContext, setJsonContext] = useState<YouTubeVideo[] | null>(null);
  const [anchorImage, setAnchorImage] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/chat/system-prompt')
      .then((r) => r.text())
      .then(setSystemPrompt)
      .catch(() => setSystemPrompt('You are a helpful YouTube analyze assistant.'));
  }, []);

  useEffect(() => {
    if (initialized || !user?.firstName || messages.length > 0) return;
    setInitialized(true);
    const firstGreeting = getFirstGreeting(user.firstName);
    setMessages([
      {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: firstGreeting,
      },
    ]);
  }, [user?.firstName, initialized, messages.length]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleSend = useCallback(
    async (content: string, attachedJson?: YouTubeVideo[] | null) => {
      const data = attachedJson ?? jsonContext;
      const userMsg: Message = {
        id: crypto.randomUUID(),
        role: 'user',
        content,
      };
      setMessages((prev) => [...prev, userMsg]);
      if (attachedJson != null) setJsonContext(attachedJson);

      const contextForAi = [
        systemPrompt,
        user ? `Current user's first name: ${user.firstName}. Last name: ${user.lastName}. Always address the user by their first name in your first message in a conversation.` : '',
        data?.length ? `Current YouTube data (${data.length} videos): Use the tools to analyze when the user asks.` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const assistantContent = await simulateAIResponse(content, contextForAi, data || []);
      const toolCalls = parseToolCalls(assistantContent);
      let toolResults: ToolResult[] = [];
      if (toolCalls.length > 0) {
        const needsData = toolCalls.some((c) => c.name !== 'generateImage');
        if (needsData && data.length === 0) {
          toolResults = [];
        } else {
          toolResults = await runTool(toolCalls, data, { anchorImage: anchorImage ?? undefined });
        }
      }
      const reply = toolCalls.length > 0 ? stripToolCalls(assistantContent) : assistantContent;

      const assistantMsg: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: reply.trim() || 'Done.',
        toolResults: toolResults.length > 0 ? toolResults : undefined,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    },
    [jsonContext, systemPrompt, user, anchorImage]
  );

  const handleJsonDropped = useCallback((data: YouTubeVideo[]) => {
    setJsonContext(data);
  }, []);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div
        style={{
          flex: 1,
          overflow: 'auto',
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        {messages.map((m) => (
          <ChatMessage
            key={m.id}
            message={m}
            userFirstName={user?.firstName}
            jsonData={jsonContext}
          />
        ))}
        <div ref={messagesEndRef} />
      </div>
      <ChatInput
        onSend={handleSend}
        onJsonDropped={handleJsonDropped}
        onAnchorImage={setAnchorImage}
        jsonContext={jsonContext}
        anchorImage={anchorImage}
      />
    </div>
  );
}

function parseToolCalls(text: string): Array<{ name: string; args: Record<string, unknown> }> {
  const calls: Array<{ name: string; args: Record<string, unknown> }> = [];
  const toolNames = ['generateImage', 'plot_metric_vs_time', 'play_video', 'compute_stats_json'];
  for (const name of toolNames) {
    const regex = new RegExp(`${name}\\s*\\(([^)]*)\\)`, 'g');
    let m: RegExpExecArray | null;
    while ((m = regex.exec(text)) !== null) {
      try {
        const argStr = m[1].trim();
        const args = argStr ? JSON.parse(`{${argStr}}`) : {};
        calls.push({ name, args });
      } catch {
        try {
          const argStr = m[1].trim();
          const args = argStr ? JSON.parse(argStr) : {};
          calls.push({ name, args });
        } catch {
          calls.push({ name, args: {} });
        }
      }
    }
  }
  return calls;
}

function stripToolCalls(text: string): string {
  return text
    .replace(/\b(generateImage|plot_metric_vs_time|play_video|compute_stats_json)\s*\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function simulateAIResponse(
  userContent: string,
  _context: string,
  _data: YouTubeVideo[]
): Promise<string> {
  const lower = userContent.toLowerCase();
  if (lower.includes('plot') || lower.includes('chart') || lower.includes('graph')) {
    const metric = lower.includes('view') ? 'view_count' : lower.includes('like') ? 'like_count' : 'view_count';
    return `Here's the trend: plot_metric_vs_time(metric: "${metric}")`;
  }
  if (lower.includes('play') || lower.includes('watch') || lower.includes('video')) {
    if (lower.includes('first')) return `play_video(selection: "first video")`;
    if (lower.includes('most viewed')) return `play_video(selection: "most viewed")`;
    return `play_video(selection: "first video")`;
  }
  if (lower.includes('stat') || lower.includes('mean') || lower.includes('median')) {
    return `compute_stats_json()`;
  }
  if (lower.includes('image') || lower.includes('generate')) {
    return `generateImage(prompt: "${userContent.slice(0, 80)}")`;
  }
  return `I can help you analyze the YouTube data. You can ask me to plot metrics over time, play a video (by "first video", "most viewed", or by title), compute statistics, or generate an image. What would you like to do?`;
}
