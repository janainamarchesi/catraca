import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { loadConfig } from './config.js';
import { scheduleGateway } from './gateway.js';
import { handlePartnerApi } from './partner-api.js';
import { seed } from './seed.js';
import { createStore } from './store.js';
import { handleWeb } from './web.js';
import { logEvent, parseCookies, sendJson } from './http.js';

export function createGateway(config) {
  return {
    schedule(cardNumber, callback, options = {}) {
      return scheduleGateway(cardNumber, callback, {
        timeScale: options.timeScale ?? config.gatewayTimeScale,
      });
    },
  };
}

export function createApp(overrides = {}) {
  const config = loadConfig(overrides);
  const store = createStore(config.dataDir);
  seed(store, config);
  const gateway = createGateway(config);

  const server = http.createServer(async (req, res) => {
    try {
      req.cookies = parseCookies(req.headers.cookie);
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

      if (req.method === 'GET' && url.pathname === '/health') {
        sendJson(res, 200, { status: 'ok' });
        return;
      }

      const handled = await handlePartnerApi(req, res, { store, config, gateway, url });
      if (handled) return;

      await handleWeb(req, res, { store, config, gateway, url });
    } catch (error) {
      logEvent('request.error', {
        message: error && error.message ? error.message : String(error),
        path: req.url,
      });
      if (!res.headersSent) {
        sendJson(res, 500, { error: 'internal_error' });
      } else {
        res.end();
      }
    }
  });

  return { server, store, config, gateway };
}

export function start(overrides = {}) {
  const app = createApp(overrides);
  return new Promise((resolve) => {
    app.server.listen(app.config.port, () => {
      const address = app.server.address();
      const port = typeof address === 'object' && address ? address.port : app.config.port;
      logEvent('server.started', { port, dataDir: app.config.dataDir });
      resolve({ ...app, port });
    });
  });
}

const isDirectRun = process.argv[1]
  && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  start().catch((error) => {
    logEvent('server.error', { message: error.message });
    process.exit(1);
  });
}
