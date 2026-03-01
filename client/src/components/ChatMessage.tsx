import type { Message } from '../pages/Chat';
import type { YouTubeVideo } from '../types';
import PlotMetricVsTime from './tools/PlotMetricVsTime';
import PlayVideo from './tools/PlayVideo';
import ComputeStatsJson from './tools/ComputeStatsJson';
import GenerateImage from './tools/GenerateImage';

interface ChatMessageProps {
  message: Message;
  userFirstName?: string;
  jsonData: YouTubeVideo[] | null;
}

export default function ChatMessage({ message, jsonData }: ChatMessageProps) {
  const isUser = message.role === 'user';
  return (
    <div
      style={{
        alignSelf: isUser ? 'flex-end' : 'flex-start',
        maxWidth: '85%',
        padding: 12,
        borderRadius: 12,
        background: isUser ? '#2a2a2a' : '#1e1e1e',
        border: '1px solid #333',
      }}
    >
      <div style={{ marginBottom: 8, color: '#888', fontSize: 12 }}>
        {isUser ? 'You' : 'Assistant'}
      </div>
      {message.content && (
        <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{message.content}</div>
      )}
      {message.toolResults?.map((tr, i) => (
        <div key={i} style={{ marginTop: 12 }}>
          {tr.tool === 'generateImage' && (
            <GenerateImage payload={tr.payload as { prompt: string; anchorImage?: string | null }} />
          )}
          {tr.tool === 'plot_metric_vs_time' && (
            <PlotMetricVsTime
              payload={tr.payload as { metric: string; timeField: string; data: YouTubeVideo[] }}
            />
          )}
          {tr.tool === 'play_video' && (
            <PlayVideo payload={tr.payload as { selection: string; data: YouTubeVideo[] }} />
          )}
          {tr.tool === 'compute_stats_json' && (
            <ComputeStatsJson
              payload={tr.payload as { data: YouTubeVideo[]; fields?: string[] }}
            />
          )}
        </div>
      ))}
    </div>
  );
}
