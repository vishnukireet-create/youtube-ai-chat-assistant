export interface YouTubeVideo {
  videoId?: string;
  videoUrl?: string;
  video_url?: string;
  title?: string;
  description?: string;
  transcript?: string;
  duration?: string;
  publishedAt?: string;
  published_at?: string;
  view_count?: number;
  like_count?: number;
  comment_count?: number;
  [key: string]: unknown;
}
