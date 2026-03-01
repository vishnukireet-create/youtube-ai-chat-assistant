import { Router } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router = Router();

router.get('/system-prompt', async (_req, res) => {
  try {
    const p = path.join(__dirname, '../../client/public/prompt_chat.txt');
    const text = await fs.readFile(p, 'utf-8');
    res.type('text/plain').send(text);
  } catch {
    res.status(404).send('System prompt not found');
  }
});

export { router as chatRouter };
