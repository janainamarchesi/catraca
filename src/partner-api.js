import { safeEqual } from './auth.js';
import {
  createPurchase,
  eventForApi,
  listShowcase,
  ticketForApi,
} from './domain.js';
import { readBody, sendJson } from './http.js';

function unauthorized(res) {
  return sendJson(res, 401, { error: 'unauthorized' });
}

export async function handlePartnerApi(req, res, ctx) {
  const { store, config, gateway, url } = ctx;
  const path = url.pathname;

  if (!path.startsWith('/api/partner/')) return false;

  const key = req.headers['x-api-key'];
  if (typeof key !== 'string' || !safeEqual(key, config.partnerKey)) {
    unauthorized(res);
    return true;
  }

  if (req.method === 'GET' && path === '/api/partner/events') {
    const events = listShowcase(store).map((event) => eventForApi(store, event));
    sendJson(res, 200, events);
    return true;
  }

  let match = /^\/api\/partner\/events\/([^/]+)\/purchases$/.exec(path);
  if (req.method === 'POST' && match) {
    let payload;
    try {
      const raw = await readBody(req);
      payload = JSON.parse(raw || '{}');
    } catch {
      sendJson(res, 422, { error: 'invalid_request' });
      return true;
    }
    const body = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
    const result = createPurchase({
      store,
      gateway,
      eventId: decodeURIComponent(match[1]),
      buyerEmail: body.buyerEmail,
      cardNumber: body.cardNumber,
      userId: null,
      channel: 'partner',
      timeScale: config.gatewayTimeScale,
    });
    if (result.ok) {
      sendJson(res, 202, {
        ticketId: result.ticket.id,
        code: result.ticket.code,
        status: result.ticket.status,
      });
      return true;
    }
    const status = {
      invalid_request: 422,
      event_not_available: 404,
      sold_out: 409,
    }[result.code] || 404;
    sendJson(res, status, { error: result.code });
    return true;
  }

  match = /^\/api\/partner\/tickets\/([^/]+)$/.exec(path);
  if (req.method === 'GET' && match) {
    const ticket = ticketForApi(store, decodeURIComponent(match[1]));
    if (!ticket) {
      sendJson(res, 404, { error: 'ticket_not_found' });
      return true;
    }
    sendJson(res, 200, ticket);
    return true;
  }

  sendJson(res, 404, { error: 'not_found' });
  return true;
}
