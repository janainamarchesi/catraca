import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/server.js';
import { createPurchase } from '../src/domain.js';

export const CREDENTIALS = {
  organizerA: { email: 'orga@catraca.test', password: 'catraca123' },
  organizerB: { email: 'orgb@catraca.test', password: 'catraca123' },
  participant: { email: 'ana@catraca.test', password: 'catraca123' },
};

export const PARTNER_KEY = 'catraca-partner-key';

export function futureDate(days = 30) {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setMinutes(0, 0, 0);
  return date.toISOString().slice(0, 16);
}

export function pastDate(days = 1) {
  const date = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 16);
}

export class Client {
  constructor(base) {
    this.base = base;
    this.cookie = '';
  }

  async request(pathname, { method = 'GET', form, json, headers = {}, redirect = 'manual' } = {}) {
    const opts = { method, redirect, headers: { ...headers } };
    if (form !== undefined) {
      opts.body = new URLSearchParams(form);
      opts.headers['content-type'] = 'application/x-www-form-urlencoded';
    }
    if (json !== undefined) {
      opts.body = JSON.stringify(json);
      opts.headers['content-type'] = 'application/json';
    }
    if (this.cookie) opts.headers.cookie = this.cookie;
    const response = await fetch(this.base + pathname, opts);
    const setCookie = response.headers.get('set-cookie');
    if (setCookie) {
      const match = /catraca_session=([^;]*)/.exec(setCookie);
      if (match) this.cookie = `catraca_session=${match[1]}`;
      if (/Max-Age=0/i.test(setCookie)) this.cookie = '';
    }
    return response;
  }

  get(pathname, options) {
    return this.request(pathname, { ...options, method: 'GET' });
  }

  postForm(pathname, form, options) {
    return this.request(pathname, { ...options, method: 'POST', form });
  }

  postJson(pathname, json, options) {
    return this.request(pathname, { ...options, method: 'POST', json });
  }

  async text(pathname, options) {
    const response = await this.get(pathname, options);
    return { response, body: await response.text() };
  }
}

export async function startApp(overrides = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'catraca-test-'));
  const app = createApp({
    dataDir,
    port: 0,
    gatewayTimeScale: 0.002,
    ...overrides,
  });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const address = app.server.address();
  const base = `http://127.0.0.1:${address.port}`;
  return {
    ...app,
    base,
    dataDir,
    client() {
      return new Client(base);
    },
    async close() {
      app.store.close();
      await new Promise((resolve) => app.server.close(resolve));
      fs.rmSync(dataDir, { recursive: true, force: true });
    },
  };
}

export async function loginApp(base, who) {
  const client = new Client(base);
  const creds = CREDENTIALS[who];
  const response = await client.postForm('/login', creds);
  if (response.status !== 303) {
    throw new Error(`login ${who} failed: ${response.status} ${await response.text()}`);
  }
  return client;
}

export async function createEvent(client, overrides = {}) {
  const form = {
    name: overrides.name || `Evento ${Math.random().toString(36).slice(2, 7)}`,
    startsAt: overrides.startsAt || futureDate(),
    venue: overrides.venue || 'Bar do Teste',
    capacity: String(overrides.capacity ?? 5),
    price: String(overrides.price ?? 100),
  };
  const response = await client.postForm('/organizer/events/new', form);
  if (response.status !== 303) {
    throw new Error(`create event failed: ${response.status} ${await response.text()}`);
  }
  const location = response.headers.get('location') || '';
  const id = location.split('/').filter(Boolean).pop();
  return { id, form };
}

export async function publishEvent(client, eventId) {
  const response = await client.postForm(`/organizer/events/${eventId}/publish`, {});
  if (response.status !== 303) {
    throw new Error(`publish failed: ${response.status} ${await response.text()}`);
  }
}

export async function createPublishedEvent(client, overrides = {}) {
  const event = await createEvent(client, overrides);
  await publishEvent(client, event.id);
  return event;
}

export function api(base, pathname, options = {}) {
  const headers = {
    'x-api-key': PARTNER_KEY,
    ...(options.headers || {}),
  };
  return fetch(base + pathname, { ...options, headers });
}

export function apiPostPurchase(base, eventId, body, key = PARTNER_KEY) {
  return fetch(`${base}/api/partner/events/${eventId}/purchases`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(key ? { 'x-api-key': key } : {}),
    },
    body: JSON.stringify(body),
  });
}

export function apiGetTicket(base, ticketId, key = PARTNER_KEY) {
  return fetch(`${base}/api/partner/tickets/${ticketId}`, {
    headers: key ? { 'x-api-key': key } : {},
  });
}

export async function waitFor(check, timeoutMs = 3000, intervalMs = 20) {
  const started = Date.now();
  let last;
  while (Date.now() - started < timeoutMs) {
    last = await check();
    if (last) return last;
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  return last;
}

export function addTicket(store, event, overrides = {}) {
  const ticket = {
    id: `tkt_${Math.random().toString(36).slice(2, 8)}`,
    code: overrides.code || `CODE${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    eventId: event.id,
    buyerEmail: overrides.buyerEmail || 'manual@example.com',
    userId: overrides.userId ?? null,
    channel: overrides.channel || 'web',
    status: overrides.status || 'confirmed',
    checkedIn: overrides.checkedIn || false,
    priceCents: overrides.priceCents ?? event.priceCents,
    createdAt: new Date().toISOString(),
    resolvedAt: null,
  };
  store.state.tickets.push(ticket);
  store.save();
  return ticket;
}

export function reserveDirect(store, gateway, eventId, card = '4000000000000001') {
  return createPurchase({
    store,
    gateway: {
      schedule(cardNumber, cb) {
        gateway.push({ cardNumber, cb });
      },
    },
    eventId,
    buyerEmail: 'direct@example.com',
    cardNumber: card,
    channel: 'web',
    timeScale: 0.002,
  });
}
