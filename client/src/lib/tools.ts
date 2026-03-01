import type { YouTubeVideo } from '../types';

export interface ToolResult {
  tool: string;
  payload: unknown;
}

export interface RunToolOptions {
  anchorImage?: string;
}

export async function runTool(
  calls: Array<{ name: string; args: Record<string, unknown> }>,
  data: YouTubeVideo[],
  options?: RunToolOptions
): Promise<ToolResult[]> {
  const results: ToolResult[] = [];
  const anchorImage = options?.anchorImage;
  for (const call of calls) {
    try {
      if (call.name === 'generateImage') {
        const prompt = (call.args.prompt ?? call.args.text ?? '') as string;
        results.push({ tool: 'generateImage', payload: { prompt, anchorImage } });
      } else if (call.name === 'plot_metric_vs_time') {
        const metric = (call.args.metric ?? 'view_count') as string;
        const timeField = (call.args.timeField ?? 'publishedAt') as string;
        results.push({ tool: 'plot_metric_vs_time', payload: { metric, timeField, data } });
      } else if (call.name === 'play_video') {
        const selection = (call.args.selection ?? 'first video') as string;
        results.push({ tool: 'play_video', payload: { selection, data } });
      } else if (call.name === 'compute_stats_json') {
        const fields = (call.args.fields as string[] | undefined) || undefined;
        results.push({ tool: 'compute_stats_json', payload: { data, fields } });
      }
    } catch (e) {
      results.push({ tool: call.name, payload: { error: String(e) } });
    }
  }
  return results;
}
