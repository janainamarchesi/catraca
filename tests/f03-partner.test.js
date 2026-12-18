import test from 'node:test';
import assert from 'node:assert/strict';
import {
  api,
  apiGetTicket,
  apiPostPurchase,
  createEvent,
  createPublishedEvent,
  loginApp,
  startApp,
  waitFor,
} from './helpers.js';

function normalize(text) {
  return text.replace(/ /g, ' ');
}

async function waitStatus(app, ticketId, status, timeout = 3000) {
  return waitFor(async () => {
    const response = await apiGetTicket(app.base, ticketId);
    const body = await response.json();
    return body.status === status ? body : null;
  }, timeout);
}

test('CA1 — GET /api/partner/events lista somente publicados com availableSeats correto', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const draft = await createEvent(organizer, { name: 'Rascunho da API', capacity: 2 });
    const published = await createPublishedEvent(organizer, { name: 'Publicado da API', capacity: 2, price: 100 });

    const response = await api(app.base, '/api/partner/events');
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.some((e) => e.id === draft.id), false);
    const item = body.find((e) => e.id === published.id);
    assert.ok(item);
    assert.deepEqual(Object.keys(item).sort(), ['availableSeats', 'id', 'name', 'priceCents', 'startsAt'].sort());
    assert.equal(item.availableSeats, 2);
    assert.equal(item.priceCents, 10000);
    const draftItem = body.find((e) => e.id === draft.id);
    assert.equal(draftItem, undefined);
  } finally {
    await app.close();
  }
});

test('CA2 — compra retorna 202 pending e a ordem dos erros é 422, 404, 409', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const event = await createPublishedEvent(organizer, { name: 'Contrato de Compra', capacity: 1 });

    const ok = await apiPostPurchase(app.base, event.id, {
      buyerEmail: 'compra@example.com',
      cardNumber: '4000000000000001',
    });
    assert.equal(ok.status, 202);
    const created = await ok.json();
    assert.match(created.ticketId, /^tkt_/);
    assert.match(created.code, /^[A-Z0-9]{8}$/);
    assert.equal(created.status, 'pending');

    const invalid = await apiPostPurchase(app.base, 'evt_inexistente', {
      buyerEmail: 'sem-email',
      cardNumber: '123',
    });
    assert.equal(invalid.status, 422);
    assert.deepEqual(await invalid.json(), { error: 'invalid_request' });

    const missingEvent = await apiPostPurchase(app.base, 'evt_inexistente', {
      buyerEmail: 'valido@example.com',
      cardNumber: '4000000000000001',
    });
    assert.equal(missingEvent.status, 404);
    assert.deepEqual(await missingEvent.json(), { error: 'event_not_available' });

    const soldOut = await apiPostPurchase(app.base, event.id, {
      buyerEmail: 'outro@example.com',
      cardNumber: '4000000000000001',
    });
    assert.equal(soldOut.status, 409);
    assert.deepEqual(await soldOut.json(), { error: 'sold_out' });

    const before = app.store.state.tickets.length;
    const authFirst = await fetch(`${app.base}/api/partner/events/evt_inexistente/purchases`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ buyerEmail: 'invalido', cardNumber: '123' }),
    });
    assert.equal(authFirst.status, 401);
    assert.equal(app.store.state.tickets.length, before);
  } finally {
    await app.close();
  }
});

test('CA3 — consulta de ingresso retorna status e checkedIn; id inexistente responde 404', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const event = await createPublishedEvent(organizer, { name: 'Consulta', capacity: 1 });
    const purchase = await apiPostPurchase(app.base, event.id, {
      buyerEmail: 'consulta@example.com',
      cardNumber: '4000000000000001',
    });
    const ticket = await purchase.json();
    const response = await apiGetTicket(app.base, ticket.ticketId);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.ticketId, ticket.ticketId);
    assert.equal(body.eventId, event.id);
    assert.equal(body.checkedIn, false);
    assert.ok(['pending', 'confirmed', 'declined'].includes(body.status));
    assert.equal(body.code, ticket.code);

    const missing = await apiGetTicket(app.base, 'tkt_inexistente');
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), { error: 'ticket_not_found' });
  } finally {
    await app.close();
  }
});

test('CA4 — compra pela API conta no painel, no check-in e no cancelamento', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const event = await createPublishedEvent(organizer, { name: 'API no Ciclo', capacity: 3, price: 50 });
    const purchase = await apiPostPurchase(app.base, event.id, {
      buyerEmail: 'ciclo@example.com',
      cardNumber: '4000000000000001',
    });
    const ticket = await purchase.json();
    await waitStatus(app, ticket.ticketId, 'confirmed');

    let management = await organizer.text(`/organizer/events/${event.id}`);
    assert.match(normalize(management.body), /data-testid="panel-confirmed">1</);
    assert.match(normalize(management.body), /R\$ 50,00/);

    const checkin = await organizer.postForm(`/organizer/events/${event.id}/checkin`, {
      code: ticket.code,
    });
    assert.equal(checkin.status, 200);
    assert.match(normalize(await checkin.text()), /Entrada liberada/);

    const cancel = await organizer.postForm(`/organizer/events/${event.id}/cancel`, {});
    assert.equal(cancel.status, 303);
    management = await organizer.text(`/organizer/events/${event.id}`);
    const body = normalize(management.body);
    assert.match(body, /data-testid="panel-confirmed">0</);
    assert.match(body, /data-testid="panel-refunded">1</);
    assert.match(body, /R\$ 0,00/);
    assert.match(body, /Evento cancelado/);
  } finally {
    await app.close();
  }
});

test('CA5 — sem chave ou com chave inválida as três rotas respondem 401 unauthorized', async () => {
  const app = await startApp();
  try {
    const routes = [
      ['GET', '/api/partner/events', undefined],
      ['POST', '/api/partner/events/evt_x/purchases', { buyerEmail: 'a@b.co', cardNumber: '4000000000000001' }],
      ['GET', '/api/partner/tickets/tkt_x', undefined],
    ];
    for (const [method, pathname, body] of routes) {
      for (const key of [null, 'chave-errada']) {
        const response = await fetch(app.base + pathname, {
          method,
          headers: {
            ...(body ? { 'content-type': 'application/json' } : {}),
            ...(key ? { 'x-api-key': key } : {}),
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
        });
        assert.equal(response.status, 401, `${method} ${pathname} key=${key}`);
        assert.deepEqual(await response.json(), { error: 'unauthorized' });
      }
    }
  } finally {
    await app.close();
  }
});

test('CA6 — publicado aparece na API; rascunho e cancelado não aparecem', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const event = await createEvent(organizer, { name: 'Ciclo de Visibilidade', capacity: 2 });

    let list = await api(app.base, '/api/partner/events');
    let body = await list.json();
    assert.equal(body.some((e) => e.id === event.id), false);

    await organizer.postForm(`/organizer/events/${event.id}/publish`, {});
    list = await api(app.base, '/api/partner/events');
    body = await list.json();
    assert.equal(body.some((e) => e.id === event.id), true);

    await organizer.postForm(`/organizer/events/${event.id}/cancel`, {});
    list = await api(app.base, '/api/partner/events');
    body = await list.json();
    assert.equal(body.some((e) => e.id === event.id), false);
  } finally {
    await app.close();
  }
});

test('CA7 — compra pela API usa o mesmo motor: ocupa vaga, respeita sold_out e aparece no painel', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const event = await createPublishedEvent(organizer, { name: 'Mesmo Motor', capacity: 1, price: 20 });
    const first = await apiPostPurchase(app.base, event.id, {
      buyerEmail: 'motor@example.com',
      cardNumber: '4000000000000001',
    });
    assert.equal(first.status, 202);
    const ticket = await first.json();

    const list = await api(app.base, '/api/partner/events');
    const events = await list.json();
    assert.equal(events.find((e) => e.id === event.id).availableSeats, 0);

    const second = await apiPostPurchase(app.base, event.id, {
      buyerEmail: 'motor2@example.com',
      cardNumber: '4000000000000001',
    });
    assert.equal(second.status, 409);

    await waitStatus(app, ticket.ticketId, 'confirmed');
    const management = await organizer.text(`/organizer/events/${event.id}`);
    assert.match(normalize(management.body), /data-testid="panel-confirmed">1</);

    const checkin = await organizer.postForm(`/organizer/events/${event.id}/checkin`, { code: ticket.code });
    assert.match(normalize(await checkin.text()), /Entrada liberada/);

    await organizer.postForm(`/organizer/events/${event.id}/cancel`, {});
    const afterCancel = await organizer.text(`/organizer/events/${event.id}`);
    assert.match(normalize(afterCancel.body), /data-testid="panel-refunded">1</);
  } finally {
    await app.close();
  }
});
