import test from 'node:test';
import assert from 'node:assert/strict';
import {
  api,
  apiGetTicket,
  apiPostPurchase,
  createEvent,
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

test('CA1 — compra na vitrine nasce pendente, confirma em até 5 s e aparece em Meus ingressos', async () => {
  const app = await startApp({ gatewayTimeScale: 0.1 });
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const event = await createPublishedEvent(organizer, { name: 'Show da Vitrine', capacity: 2, price: 100 });
    const participant = await loginApp(app.base, 'participant');

    const purchase = await participant.postForm(`/events/${event.id}/purchase`, {
      cardNumber: '4000000000000001',
    });
    assert.equal(purchase.status, 303);
    assert.match(purchase.headers.get('location') || '', /\/me\/tickets$/);

    const tickets = await participant.text('/me/tickets');
    const body = normalize(tickets.body);
    assert.match(body, /Show da Vitrine/);
    assert.match(body, /pendente/);
    const code = /<code>([A-Z0-9]{8})<\/code>/.exec(body);
    assert.ok(code, 'o código do ingresso deve aparecer');

    const confirmed = await waitFor(async () => {
      const response = await participant.text('/me/tickets');
      return normalize(response.body).includes('confirmado') ? response : null;
    }, 5000);
    assert.ok(confirmed, 'o ingresso deve ficar confirmado em até 5 s');
  } finally {
    await app.close();
  }
});

test('CA2 — pendente ocupa vaga; recusa do gateway libera a vaga', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const event = await createPublishedEvent(organizer, { name: 'Evento Recusado', capacity: 1 });
    const purchase = await apiPostPurchase(app.base, event.id, {
      buyerEmail: 'recusa@example.com',
      cardNumber: '4000000000000004',
    });
    assert.equal(purchase.status, 202);
    const ticket = await purchase.json();

    let list = await api(app.base, '/api/partner/events');
    let events = await list.json();
    assert.equal(events.find((e) => e.id === event.id).availableSeats, 0);

    const declined = await waitStatus(app, ticket.ticketId, 'declined');
    assert.ok(declined, 'o gateway deve recusar o cartão 0004');
    assert.equal(declined.checkedIn, false);

    list = await api(app.base, '/api/partner/events');
    events = await list.json();
    assert.equal(events.find((e) => e.id === event.id).availableSeats, 1);
  } finally {
    await app.close();
  }
});

test('CA3 — sem vaga a vitrine mostra Ingressos esgotados e a API responde 409 sold_out', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const event = await createPublishedEvent(organizer, { name: 'Evento Esgotado', capacity: 1 });
    const first = await apiPostPurchase(app.base, event.id, {
      buyerEmail: 'primeiro@example.com',
      cardNumber: '4000000000000003',
    });
    assert.equal(first.status, 202);

    const second = await apiPostPurchase(app.base, event.id, {
      buyerEmail: 'segundo@example.com',
      cardNumber: '4000000000000001',
    });
    assert.equal(second.status, 409);
    assert.deepEqual(await second.json(), { error: 'sold_out' });

    const participant = await loginApp(app.base, 'participant');
    const page = await participant.text(`/events/${event.id}`);
    assert.match(normalize(page.body), /Ingressos esgotados/);
  } finally {
    await app.close();
  }
});

test('CA4 — 30 compras simultâneas em lotação 5 dão 5×202 e 25×409 em duas rodadas', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    for (let round = 1; round <= 2; round += 1) {
      const event = await createPublishedEvent(organizer, {
        name: `Evento de Carga ${round}`,
        capacity: 5,
        price: 10,
      });
      const responses = await Promise.all(
        Array.from({ length: 30 }, (_, index) => apiPostPurchase(app.base, event.id, {
          buyerEmail: `carga${round}-${index}@example.com`,
          cardNumber: '4000000000000001',
        })),
      );
      const statuses = responses.map((response) => response.status);
      assert.equal(statuses.filter((s) => s === 202).length, 5);
      assert.equal(statuses.filter((s) => s === 409).length, 25);

      const list = await api(app.base, '/api/partner/events');
      const events = await list.json();
      const listed = events.find((e) => e.id === event.id);
      assert.equal(listed.availableSeats, 0);
      const occupied = app.store.state.tickets.filter(
        (t) => t.eventId === event.id && (t.status === 'pending' || t.status === 'confirmed'),
      ).length;
      assert.equal(occupied, 5);
    }
  } finally {
    await app.close();
  }
});

test('CA5 — código único e receita pelo preço vigente em cada compra', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const event = await createPublishedEvent(organizer, { name: 'Evento de Preço', capacity: 3, price: 100 });
    const first = await apiPostPurchase(app.base, event.id, {
      buyerEmail: 'preco1@example.com',
      cardNumber: '4000000000000001',
    });
    const firstTicket = await first.json();
    await waitStatus(app, firstTicket.ticketId, 'confirmed');

    const edited = await organizer.postForm(`/organizer/events/${event.id}/edit`, {
      name: 'Evento de Preço',
      startsAt: futureDate(),
      venue: 'Bar do Teste',
      capacity: '3',
      price: '150',
    });
    assert.equal(edited.status, 303);

    const second = await apiPostPurchase(app.base, event.id, {
      buyerEmail: 'preco2@example.com',
      cardNumber: '4000000000000001',
    });
    const secondTicket = await second.json();
    await waitStatus(app, secondTicket.ticketId, 'confirmed');
    assert.notEqual(firstTicket.code, secondTicket.code);

    const panel = await organizer.text(`/organizer/events/${event.id}`);
    assert.match(normalize(panel.body), /R\$ 250,00/);
    const tickets = app.store.state.tickets.filter((t) => t.eventId === event.id);
    assert.deepEqual(tickets.map((t) => t.priceCents).sort((a, b) => a - b), [10000, 15000]);
  } finally {
    await app.close();
  }
});

test('CA6 — cartão sem 16 dígitos é rejeitado antes de criar ingresso', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const event = await createPublishedEvent(organizer, { name: 'Evento de Cartão', capacity: 2 });
    const before = app.store.state.tickets.length;

    const apiResult = await apiPostPurchase(app.base, event.id, {
      buyerEmail: 'invalido@example.com',
      cardNumber: '123',
    });
    assert.equal(apiResult.status, 422);
    assert.deepEqual(await apiResult.json(), { error: 'invalid_request' });

    const participant = await loginApp(app.base, 'participant');
    const webResult = await participant.postForm(`/events/${event.id}/purchase`, {
      cardNumber: '123',
    });
    assert.equal(webResult.status, 422);
    assert.match(normalize(await webResult.text()), /16 dígitos/);
    assert.equal(app.store.state.tickets.length, before);
  } finally {
    await app.close();
  }
});

test('CA7 — evento publicado aceita compra e aparece em Meus ingressos; rascunho não aceita', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const draft = await createEvent(organizer, { name: 'Ainda Rascunho', capacity: 2 });

    const draftPurchase = await apiPostPurchase(app.base, draft.id, {
      buyerEmail: 'draft@example.com',
      cardNumber: '4000000000000001',
    });
    assert.equal(draftPurchase.status, 404);

    await organizer.postForm(`/organizer/events/${draft.id}/publish`, {});
    const participant = await loginApp(app.base, 'participant');
    const purchase = await participant.postForm(`/events/${draft.id}/purchase`, {
      cardNumber: '4000000000000001',
    });
    assert.equal(purchase.status, 303);
    const tickets = await participant.text('/me/tickets');
    assert.match(normalize(tickets.body), /Ainda Rascunho/);
  } finally {
    await app.close();
  }
});
