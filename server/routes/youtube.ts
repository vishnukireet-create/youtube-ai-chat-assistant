import { Router } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { google } from 'googleapis';
import { YoutubeTranscript } from 'youtube-transcript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router = Router();
const API_KEY = process.env.YOUTUBE_API_KEY || '';

function extractVideoId(urlOrId: string): string | null {
  const match = urlOrId.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : urlOrId.length === 11 ? urlOrId : null;
}

function extractChannelIdFromUrl(url: string): string | null {
  const handleMatch = url.match(/youtube\.com\/@([^/?]+)/);
  const channelMatch = url.match(/youtube\.com\/channel\/([^/?]+)/);
  if (channelMatch) return channelMatch[1];
  if (handleMatch) return handleMatch[1];
  return null;
}

router.post('/channel-id', async (req, res) => {
  const { channelUrl } = req.body;
  if (!channelUrl || !API_KEY) {
    return res.status(400).json({ error: 'Channel URL and YOUTUBE_API_KEY required' });
  }
  try {
    const youtube = google.youtube({ version: 'v3', auth: API_KEY });
    const idOrHandle = extractChannelIdFromUrl(channelUrl) || channelUrl.replace(/^@/, '');
    let channelId = idOrHandle;
    if (!idOrHandle.startsWith('UC') || idOrHandle.length !== 24) {
      const list = await youtube.search.list({
        part: ['snippet'],
        q: idOrHandle,
        type: ['channel'],
        maxResults: 1,
      });
      const ch = list.data.items?.[0];
      if (!ch?.snippet?.channelId) {
        const chList = await youtube.channels.list({
          part: ['id'],
          forHandle: idOrHandle.startsWith('@') ? idOrHandle : `@${idOrHandle}`,
        });
        channelId = chList.data.items?.[0]?.id || '';
      } else {
        channelId = ch.snippet.channelId!;
      }
    }
    const chInfo = await youtube.channels.list({
      part: ['contentDetails'],
      id: [channelId],
    });
    const uploadsId = chInfo.data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (!uploadsId) return res.status(404).json({ error: 'Channel or uploads playlist not found' });
    res.json({ channelId, uploadsPlaylistId: uploadsId });
  } catch (e: unknown) {
    const err = e as { message?: string };
    console.error(err);
    res.status(500).json({ error: err.message || 'Failed to resolve channel' });
  }
});

router.post('/download', async (req, res) => {
  const { channelUrl, maxVideos = 10 } = req.body;
  const max = Math.min(Math.max(Number(maxVideos) || 10, 1), 100);
  if (!channelUrl || !API_KEY) {
    return res.status(400).json({ error: 'Channel URL and YOUTUBE_API_KEY required' });
  }
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Transfer-Encoding', 'chunked');
  const sendProgress = (data: { progress: number; total: number; current?: string }) => {
    res.write(JSON.stringify(data) + '\n');
  };
  try {
    const youtube = google.youtube({ version: 'v3', auth: API_KEY });
    let channelId: string = '';
    let uploadsId: string = '';

    const idOrHandle = extractChannelIdFromUrl(channelUrl) || channelUrl.replace(/^@/, '').replace(/^https?:\/\/[^/]+\//, '');
    if (idOrHandle.startsWith('UC') && idOrHandle.length === 24) {
      channelId = idOrHandle;
    } else {
      const chList = await youtube.channels.list({
        part: ['contentDetails', 'id'],
        forHandle: idOrHandle.startsWith('@') ? idOrHandle : `@${idOrHandle}`,
      });
      const ch = chList.data.items?.[0];
      if (!ch) {
        const search = await youtube.search.list({
          part: ['snippet'],
          q: idOrHandle,
          type: ['channel'],
          maxResults: 1,
        });
        const s = search.data.items?.[0];
        channelId = (s?.snippet as { channelId?: string })?.channelId || '';
      } else {
        channelId = ch.id!;
      }
      const chInfo = await youtube.channels.list({
        part: ['contentDetails'],
        id: [channelId],
      });
      uploadsId = chInfo.data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads || '';
    }
    if (!uploadsId) {
      const chInfo = await youtube.channels.list({
        part: ['contentDetails'],
        id: [channelId],
      });
      uploadsId = chInfo.data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads || '';
    }

    const playlistItems: string[] = [];
    let nextPageToken: string | undefined;
    do {
      const list = await youtube.playlistItems.list({
        part: ['contentDetails'],
        playlistId: uploadsId,
        maxResults: 50,
        pageToken: nextPageToken,
      });
      for (const item of list.data.items || []) {
        const vid = item.contentDetails?.videoId;
        if (vid) playlistItems.push(vid);
      }
      nextPageToken = list.data.nextPageToken || undefined;
    } while (nextPageToken && playlistItems.length < max);

    const videoIds = playlistItems.slice(0, max);
    const results: Record<string, unknown>[] = [];
    const total = videoIds.length;

    for (let i = 0; i < videoIds.length; i++) {
      const videoId = videoIds[i];
      sendProgress({ progress: i, total, current: videoId });
      const [videosRes] = await Promise.all([
        youtube.videos.list({
          part: ['snippet', 'contentDetails', 'statistics'],
          id: [videoId],
        }),
      ]);
      const v = videosRes.data.items?.[0];
      if (!v) continue;
      const snippet = v.snippet || {};
      const stats = v.statistics || {};
      const duration = v.contentDetails?.duration || '';
      let transcript = '';
      try {
        const chunks = await YoutubeTranscript.fetchTranscript(videoId);
        transcript = chunks.map((c) => c.text).join(' ');
      } catch {
        transcript = '';
      }
      results.push({
        videoId,
        videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
        title: snippet.title || '',
        description: snippet.description || '',
        duration,
        publishedAt: snippet.publishedAt || '',
        view_count: Number(stats.viewCount) || 0,
        like_count: Number(stats.likeCount) || 0,
        comment_count: Number(stats.commentCount) || 0,
        transcript,
      });
    }
    sendProgress({ progress: total, total });
    res.write(JSON.stringify({ done: true, data: results }));
    res.end();
  } catch (e: unknown) {
    const err = e as { message?: string };
    console.error(err);
    res.write(JSON.stringify({ error: err.message || 'Download failed' }));
    res.end();
  }
});

router.post('/save-json', async (req, res) => {
  const { filename, data } = req.body;
  if (!filename || !data) return res.status(400).json({ error: 'filename and data required' });
  try {
    const publicDir = path.join(__dirname, '../../client/public');
    await fs.mkdir(publicDir, { recursive: true });
    const safeName = filename.replace(/[^a-zA-Z0-9_.-]/g, '_') + (filename.endsWith('.json') ? '' : '.json');
    const filepath = path.join(publicDir, safeName);
    await fs.writeFile(filepath, JSON.stringify(data, null, 2), 'utf-8');
    res.json({ path: `/public/${safeName}`, filename: safeName });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to save file' });
  }
});

export { router as youtubeRouter };
