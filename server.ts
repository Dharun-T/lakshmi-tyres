import 'dotenv/config';
import { spawn } from 'node:child_process';
import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'file:./dev.db';
}

import publicRoutes from './server/routes/public.ts';
import customerRoutes from './server/routes/customer.ts';
import adminRoutes from './server/routes/admin.ts';
import { resolveSafeUploadPath } from './server/uploads.ts';

const PORT = Number(process.env.PORT ?? 3000);
const isProduction = process.env.NODE_ENV === 'production';

function openBrowser(url: string) {
  const command = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
  const browser = spawn(command, args, { detached: true, stdio: 'ignore' });
  browser.on('error', () => {});
  browser.unref();
}

async function isLakshmiTyresAlreadyRunning(): Promise<boolean> {
  try {
    const response = await fetch(`http://127.0.0.1:${PORT}`, { signal: AbortSignal.timeout(1000) });
    const html = await response.text();
    return response.ok && html.includes('LAKSHMI TYRES');
  } catch {
    return false;
  }
}

async function startServer() {
  const url = `http://localhost:${PORT}`;
  if (!isProduction && await isLakshmiTyresAlreadyRunning()) {
    console.log(`LAKSHMI TYRES is already running at ${url}; opening it in your browser.`);
    openBrowser(url);
    return;
  }

  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = (process.env.CORS_ORIGIN ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  if (allowedOrigins.length > 0) {
    app.use(
      cors({
        origin: (origin, callback) => {
          if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
          } else {
            callback(new Error('Origin not allowed by CORS'));
          }
        },
        credentials: false,
      })
    );
  }

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  // Safe uploaded image delivery with strict path confinement
  app.get('/uploads/:filename', (req, res) => {
    const safePath = resolveSafeUploadPath(req.params.filename);
    if (!safePath || !fs.existsSync(safePath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(safePath);
  });

  // API routers
  app.use('/api', publicRoutes);
  app.use('/api/customer', customerRoutes);
  app.use('/api/admin', adminRoutes);

  // Unknown API route handler
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  // Global error handler (handles multer errors cleanly)
  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message = err?.message || 'Internal server error';
    const isUploadError =
      err?.name === 'MulterError' || message.includes('Invalid file type') || message.includes('JPEG');
    if (!isUploadError) {
      console.error('Unhandled server error:', err);
    }
    res.status(isUploadError ? 400 : 500).json({ error: message });
  });

  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LAKSHMI TYRES server running at ${url}`);
    if (!isProduction) {
      openBrowser(url);
    }
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
