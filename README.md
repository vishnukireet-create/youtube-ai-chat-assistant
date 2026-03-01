# YouTube AI Assistant

Full-stack app with user accounts, YouTube channel download, and chat with analysis tools.

## Setup

1. **Install dependencies**
   ```bash
   npm install
   cd server && npm install && npx prisma generate && npx prisma db push
   cd ../client && npm install
   ```

2. **Environment (server)**
   - Copy `server/.env.example` to `server/.env` and fill in your values.
   - `YOUTUBE_API_KEY` – [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com) key (required for Channel Download).
   - `JWT_SECRET` – optional for dev; set a strong value in production.

3. **Run**
   - From project root: `npm run dev` (runs server + client).
   - Or: `cd server && npm run dev` and `cd client && npm run dev`.
   - App: http://localhost:5173 (Vite). API: http://localhost:3000.

## Features

- **Phase 1 – Foundation**: Create account (First + Last name), login, DB schema (Prisma/SQLite). Chat uses user’s first name in the first message.
- **Phase 2 – YouTube Channel Download**: Tab “YouTube Channel Download”; enter channel URL and max videos (default 10, max 100); progress bar; download/save JSON. Test: use https://www.youtube.com/@veritasium, then “Save to public” to create `public/veritasium_data.json`.
- **Phase 3 – JSON in Chat**: Drag-and-drop JSON into chat; file is loaded into conversation context and used by tools. System prompt in `public/prompt_chat.txt` defines the YouTube analyze assistant.
- **Phase 4 – Tools**: `generateImage`, `plot_metric_vs_time`, `play_video`, `compute_stats_json`; all described in `prompt_chat.txt`.
