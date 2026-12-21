import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addTicket,
  apiGetTicket,
  apiPostPurchase,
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

async function buyOnWeb(app, eventId) {
  const participant = await loginApp(app.base, 'participant');
  const response = await participant.postForm(`/events/${eventId}/purchase`, {
    cardNumber: '4000000000000001',
  });
  assert.equal(response.status, 303);
  const tickets = await participant.text('/me/tickets');
  const code = /<code>([A-Z0-9]{8})<\/code>/.exec(normalize(tickets.body));
  assert.ok(code);
  await waitFor(async () => {
    const page = await participant.text('/me/tickets');
    return normalize(page.body).includes('confirmado');
  }, 3000);
  return code[1];
}

async function setupEvent(app) {
  const organizer = await loginApp(app.base, 'organizerA');
  const event = await createPublishedEvent(organizer, {
    name: 'Evento de Check-in',
    capacity: 3,
    price: 100,
  });
  const c1 = await buyOnWeb(app, event.id);
  const purchase = await apiPostPurchase(app.base, event.id, {
    buyerEmail: 'pendente@example.com',
    cardNumber: '4000000000000004',
  });
  assert.equal(purchase.status, 202);
  const pending = await purchase.json();
  await waitStatus(app, pending.ticketId, 'declined');
  return { organizer, event, c1, c2: pending.code };
}

test('CA1 — check-in segue a ordem exata das mensagens de R10', async () => {
  const app = await startApp();
  try {
    const { organizer, event, c1, c2 } = await setupEvent(app);

    const first = await organizer.postForm(`/organizer/events/${event.id}/checkin`, { code: c1 });
    assert.equal(first.status, 200);
    assert.match(normalize(await first.text()), /Entrada liberada/);

    const again = await organizer.postForm(`/organizer/events/${event.id}/checkin`, { code: c1 });
    assert.match(normalize(await again.text()), /Ingresso já utilizado/);

    const notConfirmed = await organizer.postForm(`/organizer/events/${event.id}/checkin`, { code: c2 });
    assert.match(normalize(await notConfirmed.text()), /Ingresso não confirmado/);

    const invalid = await organizer.postForm(`/organizer/events/${event.id}/checkin`, { code: 'ZZZZZZZZ' });
    assert.match(normalize(await invalid.text()), /Ingresso inválido para este evento/);

    const b = await loginApp(app.base, 'organizerB');
    const otherEvent = await createPublishedEvent(b, { name: 'Evento de Outro Organizador', capacity: 1 });
    const otherPurchase = await apiPostPurchase(app.base, otherEvent.id, {
      buyerEmail: 'outro-evento@example.com',
      cardNumber: '4000000000000001',
    });
    const otherTicket = await otherPurchase.json();
    await waitStatus(app, otherTicket.ticketId, 'confirmed');
    const otherCode = await organizer.postForm(`/organizer/events/${event.id}/checkin`, {
      code: otherTicket.code,
    });
    assert.match(normalize(await otherCode.text()), /Ingresso inválido para este evento/);

    await organizer.postForm(`/organizer/events/${event.id}/cancel`, {});
    const cancelled = await organizer.postForm(`/organizer/events/${event.id}/checkin`, { code: c1 });
    assert.match(normalize(await cancelled.text()), /Evento cancelado/);
    const invalidWins = await organizer.postForm(`/organizer/events/${event.id}/checkin`, {
      code: otherTicket.code,
    });
    assert.match(normalize(await invalidWins.text()), /Ingresso inválido para este evento/);
  } finally {
    await app.close();
  }
});

test('CA2 — painel mostra os números derivados dos ingressos', async () => {
  const app = await startApp();
  try {
    const { organizer, event, c1 } = await setupEvent(app);
    await organizer.postForm(`/organizer/events/${event.id}/checkin`, { code: c1 });
    addTicket(app.store, event, { status: 'pending', priceCents: 10000 });
    addTicket(app.store, event, { status: 'refunded', priceCents: 10000 });

    const page = await organizer.text(`/organizer/events/${event.id}`);
    const body = normalize(page.body);
    assert.match(body, /data-testid="panel-confirmed">1</);
    assert.match(body, /data-testid="panel-pending">1</);
    assert.match(body, /data-testid="panel-checkins">1</);
    assert.match(body, /data-testid="panel-available">1</);
    assert.match(body, /data-testid="panel-revenue">R\$ 100,00</);
    assert.match(body, /data-testid="panel-refunded">1</);
  } finally {
    await app.close();
  }
});

test('CA3 — check-in e painel são restritos ao organizador dono', async () => {
  const app = await startApp();
  try {
    const { event, c1 } = await setupEvent(app);
    const b = await loginApp(app.base, 'organizerB');
    const bPanel = await b.get(`/organizer/events/${event.id}`);
    assert.equal(bPanel.status, 404);
    assert.doesNotMatch(normalize(await bPanel.text()), /Evento de Check-in/);
    const ticketBefore = app.store.state.tickets.find((t) => t.code === c1);
    const bCheckin = await b.postForm(`/organizer/events/${event.id}/checkin`, { code: c1 });
    assert.equal(bCheckin.status, 404);
    assert.equal(ticketBefore.checkedIn, false);

    const participant = await loginApp(app.base, 'participant');
    const participantPanel = await participant.get(`/organizer/events/${event.id}`);
    assert.equal(participantPanel.status, 403);
    const participantCheckin = await participant.postForm(`/organizer/events/${event.id}/checkin`, { code: c1 });
    assert.equal(participantCheckin.status, 403);
  } finally {
    await app.close();
  }
});

test('CA4 — check-in bem-sucedido marca checkedIn e incrementa Check-ins', async () => {
  const app = await startApp();
  try {
    const { organizer, event, c1 } = await setupEvent(app);
    const before = await organizer.text(`/organizer/events/${event.id}`);
    assert.match(normalize(before.body), /data-testid="panel-checkins">0</);

    const response = await organizer.postForm(`/organizer/events/${event.id}/checkin`, { code: c1 });
    assert.match(normalize(await response.text()), /Entrada liberada/);
    const ticket = app.store.state.tickets.find((t) => t.code === c1);
    assert.equal(ticket.checkedIn, true);
    const after = await organizer.text(`/organizer/events/${event.id}`);
    assert.match(normalize(after.body), /data-testid="panel-checkins">1</);
    assert.match(normalize(after.body), /data-testid="panel-confirmed">1</);
  } finally {
    await app.close();
  }
});

test('CA5 — o dono do evento de F01 usa check-in e painel; outro organizador não', async () => {
  const app = await startApp();
  try {
    const { organizer, event, c1 } = await setupEvent(app);
    const own = await organizer.text(`/organizer/events/${event.id}`);
    assert.equal(own.response.status, 200);
    const checkin = await organizer.postForm(`/organizer/events/${event.id}/checkin`, { code: c1 });
    assert.match(normalize(await checkin.text()), /Entrada liberada/);

    const b = await loginApp(app.base, 'organizerB');
    const other = await b.text(`/organizer/events/${event.id}`);
    assert.equal(other.response.status, 404);
    const otherCheckin = await b.postForm(`/organizer/events/${event.id}/checkin`, { code: c1 });
    assert.equal(otherCheckin.status, 404);
  } finally {
    await app.close();
  }
});

test('CA6 — ingresso confirmado de F02 conta em Confirmados e Check-ins', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const event = await createPublishedEvent(organizer, { name: 'Ponte F02-F04', capacity: 2 });
    const purchase = await apiPostPurchase(app.base, event.id, {
      buyerEmail: 'ponte@example.com',
      cardNumber: '4000000000000001',
    });
    const ticket = await purchase.json();
    await waitStatus(app, ticket.ticketId, 'confirmed');

    const checkin = await organizer.postForm(`/organizer/events/${event.id}/checkin`, { code: ticket.code });
    assert.match(normalize(await checkin.text()), /Entrada liberada/);

    const page = await organizer.text(`/organizer/events/${event.id}`);
    const body = normalize(page.body);
    assert.match(body, /data-testid="panel-confirmed">1</);
    assert.match(body, /data-testid="panel-checkins">1</);
  } finally {
    await app.close();
  }
});
