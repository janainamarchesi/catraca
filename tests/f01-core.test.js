import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addTicket,
  api,
  createEvent,
  futureDate,
  loginApp,
  pastDate,
  publishEvent,
  startApp,
} from './helpers.js';

test('CA1 — evento válido nasce rascunho e entradas inválidas são rejeitadas', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const valid = await organizer.postForm('/organizer/events/new', {
      name: 'Evento Válido',
      startsAt: futureDate(),
      venue: 'Bar',
      capacity: '10',
      price: '100',
    });
    assert.equal(valid.status, 303);
    const location = valid.headers.get('location');
    assert.match(location, /^\/organizer\/events\/evt_/);
    const management = await organizer.text(location);
    assert.equal(management.response.status, 200);
    assert.match(management.body, /Evento Válido/);
    assert.match(management.body, /rascunho/);

    const past = await organizer.postForm('/organizer/events/new', {
      name: 'Passado',
      startsAt: pastDate(),
      venue: 'Bar',
      capacity: '10',
      price: '100',
    });
    assert.equal(past.status, 422);
    assert.match(await past.text(), /futuro/);

    const zeroCapacity = await organizer.postForm('/organizer/events/new', {
      name: 'Sem lotação',
      startsAt: futureDate(),
      venue: 'Bar',
      capacity: '0',
      price: '100',
    });
    assert.equal(zeroCapacity.status, 422);

    const zeroPrice = await organizer.postForm('/organizer/events/new', {
      name: 'Sem preço',
      startsAt: futureDate(),
      venue: 'Bar',
      capacity: '10',
      price: '0',
    });
    assert.equal(zeroPrice.status, 422);

    const negative = await organizer.postForm('/organizer/events/new', {
      name: 'Negativo',
      startsAt: futureDate(),
      venue: 'Bar',
      capacity: '-1',
      price: '-10',
    });
    assert.equal(negative.status, 422);
  } finally {
    await app.close();
  }
});

test('CA2 — rascunho fica fora da vitrine e da API; publicado aparece', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const event = await createEvent(organizer, { name: 'Evento de Visibilidade', capacity: 3 });

    const visitor = app.client();
    let showcase = await visitor.text('/');
    assert.doesNotMatch(showcase.body, /Evento de Visibilidade/);

    let list = await api(app.base, '/api/partner/events');
    let listBody = await list.json();
    assert.equal(listBody.some((e) => e.id === event.id), false);

    await publishEvent(organizer, event.id);

    showcase = await visitor.text('/');
    assert.match(showcase.body, /Evento de Visibilidade/);

    const management = await organizer.text(`/organizer/events/${event.id}`);
    assert.equal(management.response.status, 200);
    assert.match(management.body, /Evento de Visibilidade/);
    assert.match(management.body, new RegExp(event.id));

    list = await api(app.base, '/api/partner/events');
    listBody = await list.json();
    assert.equal(listBody.some((e) => e.id === event.id), true);
  } finally {
    await app.close();
  }
});

test('CA3 — lotação não cai abaixo das ocupadas; preço novo não altera ingresso antigo', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const event = await createEvent(organizer, { name: 'Evento de Edição', capacity: 3, price: 100 });
    const stored = app.store.state.events.find((e) => e.id === event.id);
    addTicket(app.store, stored, { status: 'confirmed', priceCents: 10000 });
    addTicket(app.store, stored, { status: 'pending', priceCents: 10000 });

    const below = await organizer.postForm(`/organizer/events/${event.id}/edit`, {
      name: 'Evento de Edição',
      startsAt: futureDate(),
      venue: 'Bar',
      capacity: '1',
      price: '100',
    });
    assert.equal(below.status, 422);
    assert.match(await below.text(), /abaixo das vagas ocupadas/);

    const accepted = await organizer.postForm(`/organizer/events/${event.id}/edit`, {
      name: 'Evento de Edição',
      startsAt: futureDate(),
      venue: 'Bar',
      capacity: '4',
      price: '150',
    });
    assert.equal(accepted.status, 303);

    const updated = app.store.state.events.find((e) => e.id === event.id);
    assert.equal(updated.capacity, 4);
    assert.equal(updated.priceCents, 15000);
    const oldTickets = app.store.state.tickets.filter((t) => t.eventId === event.id);
    assert.deepEqual(oldTickets.map((t) => t.priceCents), [10000, 10000]);
  } finally {
    await app.close();
  }
});

test('CA4 — organizador B não vê o evento de A; participante e visitante não acessam a área', async () => {
  const app = await startApp();
  try {
    const a = await loginApp(app.base, 'organizerA');
    const event = await createEvent(a, { name: 'Segredo do Organizador A' });

    const b = await loginApp(app.base, 'organizerB');
    const bHome = await b.text('/organizer');
    assert.equal(bHome.response.status, 200);
    assert.doesNotMatch(bHome.body, /Segredo do Organizador A/);

    const direct = await b.text(`/organizer/events/${event.id}`);
    assert.equal(direct.response.status, 404);
    assert.doesNotMatch(direct.body, /Segredo do Organizador A/);

    const participant = await loginApp(app.base, 'participant');
    const participantHome = await participant.get('/organizer');
    assert.equal(participantHome.status, 403);

    const visitor = app.client();
    const visitorHome = await visitor.get('/organizer');
    assert.equal(visitorHome.status, 403);
  } finally {
    await app.close();
  }
});

test('CA6 — participante cria conta, entra, vê a própria sessão e sai', async () => {
  const app = await startApp();
  try {
    const visitor = app.client();
    const email = `novo-${Date.now()}@example.com`;
    const signup = await visitor.postForm('/signup', {
      name: 'Nova Participante',
      email,
      password: 'segredo123',
    });
    assert.equal(signup.status, 303);

    const home = await visitor.text('/');
    assert.equal(home.response.status, 200);
    assert.match(home.body, /Nova Participante/);

    const logout = await visitor.postForm('/logout', {});
    assert.equal(logout.status, 303);
    const afterLogout = await visitor.text('/');
    assert.doesNotMatch(afterLogout.body, /Nova Participante/);

    const badLogin = await visitor.postForm('/login', { email, password: 'errada' });
    assert.equal(badLogin.status, 401);
    const goodLogin = await visitor.postForm('/login', { email, password: 'segredo123' });
    assert.equal(goodLogin.status, 303);
  } finally {
    await app.close();
  }
});

test('CA5 — cada evento tem URL de gestão própria e estável', async () => {
  const app = await startApp();
  try {
    const organizer = await loginApp(app.base, 'organizerA');
    const event = await createEvent(organizer, { name: 'Evento com URL' });
    const first = await organizer.text(`/organizer/events/${event.id}`);
    const second = await organizer.text(`/organizer/events/${event.id}`);
    assert.equal(first.response.status, 200);
    assert.equal(second.response.status, 200);
    assert.match(first.body, new RegExp(event.id));
  } finally {
    await app.close();
  }
});
