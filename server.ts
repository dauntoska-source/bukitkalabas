import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer } from 'ws';
import { ArcadeBattleHub } from './server/arcadeEngine.ts';
import {
  handleDeleteSlot,
  handleGetArcadeProfile,
  handleGetSlots,
  handleGetSyncStatus,
  handleReportQuotaExceeded,
  handleSaveArcadeProfile,
  handleSaveSlot,
} from './server/cloudSyncServer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function bootstrap() {
  const app = express();
  const server = http.createServer(app);
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Account Cloud Save & Arcade Profile Sync Endpoints
  app.get('/api/sync/status', handleGetSyncStatus);
  app.post('/api/sync/report-quota-exceeded', handleReportQuotaExceeded);
  app.get('/api/sync/slots/:userId', handleGetSlots);
  app.post('/api/sync/slots/:userId/:slotId', handleSaveSlot);
  app.delete('/api/sync/slots/:userId/:slotId', handleDeleteSlot);
  app.get('/api/sync/arcade-profile/:userId', handleGetArcadeProfile);
  app.post('/api/sync/arcade-profile/:userId', handleSaveArcadeProfile);

  // WebSocket Server for Arcade Cross-Account PvP Battle
  const arcadeHub = new ArcadeBattleHub();
  const wss = new WebSocketServer({ noServer: true });

  wss.on('connection', (ws) => {
    arcadeHub.registerSocket(ws);
    ws.on('message', (data) => {
      arcadeHub.handleMessage(ws, data.toString());
    });
    ws.on('close', () => {
      arcadeHub.unregisterSocket(ws);
    });
    ws.on('error', () => {
      arcadeHub.unregisterSocket(ws);
    });
  });

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = request.url || '';
    if (reqUrl.startsWith('/ws/arcade')) {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const hasDistIndex = fs.existsSync(path.join(distDir, 'index.html'));
  const isDevCommand = process.env.npm_lifecycle_event === 'dev';
  const isProd =
    !isDevCommand &&
    hasDistIndex &&
    (process.env.NODE_ENV === 'production' ||
      process.env.npm_lifecycle_event === 'start' ||
      Boolean(process.env.K_SERVICE));

  if (isProd) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(port, '0.0.0.0', () => {
    console.log(`Bukit Kalabas server listening on http://0.0.0.0:${port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
