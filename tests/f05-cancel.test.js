import test from 'node:test';
import assert from 'node:assert/strict';
import {
  api,
  apiGetTicket,
  apiPostPurchase,
  createPublishedEvent,
  futureDate,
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

async function setupCancellable(app) {
  const organizer = await loginApp(app.base, 'organizerA');
  const event = await createPublishedEvent(organizer, {
    name: 'Evento para Cancelar',
    capacity: 3,
    price: 100,
  });
  const confirmedPurchase = await apiPostPurchase(app.base, event.id, {
    buyerEmail: 'confirmado@example.com',
    cardNumber: '4000000000000001',
  });
  const confirmed = await confirmedPurchase.json();
  await waitStatus(app, confirmed.ticketId, 'confirmed');

  const pendingPurchase = await apiPostPurchase(app.base, event.id, {
    buyerEmail: 'pendente@example.com',
    cardNumber: '4000000000000003',
  });
  const pending = await pendingPurchase.json();
  assert.equal(pending.status, 'pending');

  const cancel = await organizer.postForm(`/organizer/events/${event.id}/cancel`, {});
  assert.equal(cancel.status, 303);
  return { organizer, event, confirmed, pending };
}

test('CA1 — cancelado sai da vitrine/API, recusa compra 404 e bloqueia edição/republicação', async () => {
  const app = await startApp({ gatewayTimeScale: 0.02 });
  try {
    const { organizer, event } = await setupCancellable(app);

    const visitor = app.client();
    const showcase = await visitor.text('/');
    assert.doesNotMatch(normalize(showcase.body), /Evento para Cancelar/);

    const list = await api(app.base, '/api/partner/events');
    const events = await list.json();
    assert.equal(events.some((e) => e.id === event.id), false);

    const buy = await apiPostPurchase(app.base, event.id, {
      buyerEmail: 'depois@example.com',
      cardNumber: '4000000000000001',
    });
    assert.equal(buy.status, 404);
    assert.deepEqual(await buy.json(), { error: 'event_not_available' });

    const edit = await organizer.postForm(`/organizer/events/${event.id}/edit`, {
      name: 'Tentativa',
      startsAt: futureDate(),
      venue: 'Bar',
      capacity: '3',
      price: '100',
    });
    assert.equal(edit.status, 422);
    assert.match(normalize(await edit.text()), /cancelado não pode ser editado/);

    const publish = await organizer.postForm(`/organizer/events/${event.id}/publish`, {});
    assert.equal(publish.status, 409);
  } finally {
    await app.close();
  }
});

test('CA2 — cascata em ≤10 s e resposta tardia do gateway não muda status', async () => {
  const app = await startApp({ gatewayTimeScale: 0.02 });
  try {
    const { organizer, confirmed, pending } = await setupCancellable(app);
    const refunded = await waitFor(async () => {
      const response = await apiGetTicket(app.base, confirmed.ticketId);
      const body = await response.json();
      return body.status === 'refunded' ? body : null;
    }, 10000);
    assert.ok(refunded, 'confirmado deve virar estornado em até 10 s');
    const cancelled = await waitFor(async () => {
      const response = await apiGetTicket(app.base, pending.ticketId);
      const body = await response.json();
      return body.status === 'cancelled' ? body : null;
    }, 10000);
    assert.ok(cancelled, 'pendente deve virar cancelado em até 10 s');

    // 0003 schedules 600–800 ms at this scale; wait past it.
    await new Promise((resolve) => setTimeout(resolve, 1200));
    assert.equal((await (await apiGetTicket(app.base, pending.ticketId)).json()).status, 'cancelled');
    assert.equal((await (await apiGetTicket(app.base, confirmed.ticketId)).json()).status, 'refunded');

    // A late declined response (0004) must be ignored too.
    const secondEvent = await createPublishedEvent(organizer, { name: 'Cancelamento com 0004', capacity: 1 });
    const declinedPurchase = await apiPostPurchase(app.base, secondEvent.id, {
      buyerEmail: 'late-decline@example.com',
      cardNumber: '4000000000000004',
    });
    const declinedTicket = await declinedPurchase.json();
    assert.equal(declinedTicket.status, 'pending');
    await organizer.postForm(`/organizer/events/${secondEvent.id}/cancel`, {});
    await new Promise((resolve) => setTimeout(resolve, 1200));
    const lateDeclined = await apiGetTicket(app.base, declinedTicket.ticketId);
    assert.equal((await lateDeclined.json()).status, 'cancelled');
  } finally {
    await app.close();
  }
});

test('CA3 — painel pós-cancelamento zera e conta estornados', async () => {
  const app = await startApp({ gatewayTimeScale: 0.02 });
  try {
    const { organizer, event } = await setupCancellable(app);
    const page = await organizer.text(`/organizer/events/${event.id}`);
    const body = normalize(page.body);
    assert.match(body, /data-testid="panel-confirmed">0</);
    assert.match(body, /data-testid="panel-pending">0</);
    assert.match(body, /data-testid="panel-checkins">0</);
    assert.match(body, /data-testid="panel-available">0</);
    assert.match(body, /data-testid="panel-revenue">R\$ 0,00</);
    assert.match(body, /data-testid="panel-refunded">1</);
  } finally {
    await app.close();
  }
});

test('CA4 — check-in de evento cancelado responde Evento cancelado', async () => {
  const app = await startApp({ gatewayTimeScale: 0.02 });
  try {
    const { organizer, event, confirmed } = await setupCancellable(app);
    const page = await organizer.text(`/organizer/events/${event.id}`);
    const body = normalize(page.body);
    assert.match(body, /data-testid="event-cancelled"/);
    assert.doesNotMatch(body, /name="code"/);

    const response = await organizer.postForm(`/organizer/events/${event.id}/checkin`, {
      code: confirmed.code,
    });
    assert.equal(response.status, 200);
    assert.match(normalize(await response.text()), /data-testid="checkin-message"><strong>Evento cancelado<\/strong>/);
  } finally {
    await app.close();
  }
});

test('CA5 — converte ingressos de F02 e ignora resposta tardia', async () => {
  const app = await startApp({ gatewayTimeScale: 0.02 });
  try {
    const { pending, confirmed } = await setupCancellable(app);
    assert.equal((await (await apiGetTicket(app.base, pending.ticketId)).json()).status, 'cancelled');
    assert.equal((await (await apiGetTicket(app.base, confirmed.ticketId)).json()).status, 'refunded');
    await new Promise((resolve) => setTimeout(resolve, 1200));
    assert.equal((await (await apiGetTicket(app.base, pending.ticketId)).json()).status, 'cancelled');
  } finally {
    await app.close();
  }
});

test('CA6 — painel de F04 após cancelamento mostra zeros e Estornados N', async () => {
  const app = await startApp({ gatewayTimeScale: 0.02 });
  try {
    const { organizer, event } = await setupCancellable(app);
    const page = await organizer.text(`/organizer/events/${event.id}`);
    const body = normalize(page.body);
    assert.match(body, /data-testid="panel-confirmed">0</);
    assert.match(body, /data-testid="panel-pending">0</);
    assert.match(body, /data-testid="panel-checkins">0</);
    assert.match(body, /data-testid="panel-available">0</);
    assert.match(body, /data-testid="panel-revenue">R\$ 0,00</);
    assert.match(body, /data-testid="panel-refunded">1</);
  } finally {
    await app.close();
  }
});
