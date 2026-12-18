import crypto from 'node:crypto';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomToken(length) {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return out;
}

export function newEventId() {
  return `evt_${crypto.randomBytes(4).toString('hex').slice(0, 6)}`;
}

export function newTicketId() {
  return `tkt_${crypto.randomBytes(4).toString('hex').slice(0, 6)}`;
}

export function newTicketCode(store) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = randomToken(8);
    if (!store.state.tickets.some((t) => t.code === code)) return code;
  }
  return randomToken(10);
}

export function isValidEmail(value) {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isValidCardNumber(value) {
  return typeof value === 'string' && /^\d{16}$/.test(value);
}

export function parseStartsAt(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function occupy(event, tickets) {
  return tickets.filter(
    (t) => t.eventId === event.id && (t.status === 'pending' || t.status === 'confirmed'),
  ).length;
}

export function availableSeats(store, event) {
  if (!event || event.status === 'cancelled') return 0;
  const tickets = store.state.tickets;
  return Math.max(0, event.capacity - occupy(event, tickets));
}

export function listShowcase(store) {
  return store.state.events
    .filter((e) => e.status === 'published')
    .sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
}

export function getEvent(store, eventId) {
  return store.state.events.find((e) => e.id === eventId) || null;
}

export function getOwnedEvent(store, eventId, organizerId) {
  const event = getEvent(store, eventId);
  if (!event || event.organizerId !== organizerId) return null;
  return event;
}

export function listOwnedEvents(store, organizerId) {
  return store.state.events
    .filter((e) => e.organizerId === organizerId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function readCapacity(input) {
  const value = Number(input.capacity);
  return Number.isInteger(value) ? value : NaN;
}

function readPriceCents(input) {
  if (input.priceCents !== undefined && input.priceCents !== '') {
    const value = Number(input.priceCents);
    return Number.isFinite(value) ? Math.round(value) : NaN;
  }
  const reais = Number(input.price);
  return Number.isFinite(reais) ? Math.round(reais * 100) : NaN;
}

export function validateEventInput(input, now = Date.now()) {
  const errors = [];
  const name = String(input.name ?? '').trim();
  const venue = String(input.venue ?? '').trim();
  const capacity = readCapacity(input);
  const priceCents = readPriceCents(input);
  const startsAt = parseStartsAt(input.startsAt);

  if (!name) errors.push('Informe o nome do evento.');
  if (!venue) errors.push('Informe o local do evento.');
  if (!Number.isInteger(capacity) || capacity < 1) {
    errors.push('A lotação deve ser um número inteiro maior ou igual a 1.');
  }
  if (!Number.isFinite(priceCents) || priceCents <= 0) {
    errors.push('O preço deve ser maior que zero.');
  }
  if (!startsAt || startsAt.getTime() <= now) {
    errors.push('A data de início precisa estar no futuro.');
  }

  return {
    errors,
    value: {
      name,
      venue,
      capacity,
      priceCents,
      startsAt: startsAt ? startsAt.toISOString() : null,
    },
  };
}

export function createEvent(store, organizerId, input, now = Date.now()) {
  const validation = validateEventInput(input, now);
  if (validation.errors.length) return { ok: false, errors: validation.errors };
  const event = {
    id: newEventId(),
    organizerId,
    ...validation.value,
    status: 'draft',
    createdAt: new Date(now).toISOString(),
    updatedAt: new Date(now).toISOString(),
  };
  store.state.events.push(event);
  store.save();
  return { ok: true, event };
}

export function updateEvent(store, organizerId, eventId, input, now = Date.now()) {
  const event = getOwnedEvent(store, eventId, organizerId);
  if (!event) return { ok: false, code: 'not_found' };
  if (event.status === 'cancelled') {
    return { ok: false, code: 'invalid_state', errors: ['Evento cancelado não pode ser editado.'] };
  }
  const validation = validateEventInput(input, now);
  if (validation.errors.length) return { ok: false, errors: validation.errors };
  const taken = occupy(event, store.state.tickets);
  if (validation.value.capacity < taken) {
    return {
      ok: false,
      errors: [`A lotação não pode ficar abaixo das vagas ocupadas (${taken}).`],
    };
  }
  Object.assign(event, validation.value, { updatedAt: new Date(now).toISOString() });
  store.save();
  return { ok: true, event };
}

export function publishEvent(store, organizerId, eventId, now = Date.now()) {
  const event = getOwnedEvent(store, eventId, organizerId);
  if (!event) return { ok: false, code: 'not_found' };
  if (event.status !== 'draft') return { ok: false, code: 'invalid_state' };
  event.status = 'published';
  event.updatedAt = new Date(now).toISOString();
  store.save();
  return { ok: true, event };
}

/**
 * Reserve a seat and create a pending ticket.
 *
 * R07 depends on this function being synchronous between reading the occupied
 * seats and pushing the ticket. Do not introduce an `await` in that window.
 */
export function createPurchase({
  store,
  gateway,
  eventId,
  buyerEmail,
  cardNumber,
  userId = null,
  channel = 'web',
  timeScale = 1,
  now = Date.now(),
}) {
  if (!isValidEmail(buyerEmail) || !isValidCardNumber(cardNumber)) {
    return { ok: false, code: 'invalid_request' };
  }

  const event = getEvent(store, eventId);
  if (!event || event.status !== 'published') {
    return { ok: false, code: 'event_not_available' };
  }

  const seats = availableSeats(store, event);
  if (seats <= 0) return { ok: false, code: 'sold_out' };

  const ticket = {
    id: newTicketId(),
    code: newTicketCode(store),
    eventId: event.id,
    buyerEmail,
    userId,
    channel,
    status: 'pending',
    checkedIn: false,
    priceCents: event.priceCents,
    createdAt: new Date(now).toISOString(),
    resolvedAt: null,
  };

  store.state.tickets.push(ticket);
  store.save();

  gateway.schedule(cardNumber, (approved) => {
    resolveGateway(store, ticket.id, approved);
  }, { timeScale });

  return { ok: true, ticket };
}

export function resolveGateway(store, ticketId, approved, now = Date.now()) {
  const ticket = store.state.tickets.find((t) => t.id === ticketId);
  if (!ticket || ticket.status !== 'pending') return { ok: false, ignored: true };
  ticket.status = approved ? 'confirmed' : 'declined';
  ticket.resolvedAt = new Date(now).toISOString();
  store.save();
  return { ok: true, ticket };
}

export function checkIn(store, eventId, organizerId, code) {
  const event = getOwnedEvent(store, eventId, organizerId);
  if (!event) return { ok: false, reason: 'not_found' };

  const normalized = String(code ?? '').trim().toUpperCase();
  const ticket = store.state.tickets.find(
    (t) => t.eventId === event.id && t.code.toUpperCase() === normalized,
  );
  if (!ticket) return { ok: false, reason: 'invalid' };
  if (event.status === 'cancelled') return { ok: false, reason: 'cancelled' };
  if (ticket.status !== 'confirmed') return { ok: false, reason: 'not_confirmed' };
  if (ticket.checkedIn) return { ok: false, reason: 'used' };
  ticket.checkedIn = true;
  store.save();
  return { ok: true, reason: 'ok', ticket };
}

export function panel(store, eventId) {
  const event = getEvent(store, eventId);
  if (!event) return null;
  const tickets = store.state.tickets.filter((t) => t.eventId === event.id);
  const confirmed = tickets.filter((t) => t.status === 'confirmed');
  const pending = tickets.filter((t) => t.status === 'pending');
  const refunded = tickets.filter((t) => t.status === 'refunded');
  return {
    confirmed: confirmed.length,
    pending: pending.length,
    checkIns: confirmed.filter((t) => t.checkedIn).length,
    availableSeats: availableSeats(store, event),
    revenueCents: confirmed.reduce((sum, t) => sum + t.priceCents, 0),
    refunded: refunded.length,
    total: tickets.length,
  };
}

export function cancelEvent(store, organizerId, eventId, now = Date.now()) {
  const event = getOwnedEvent(store, eventId, organizerId);
  if (!event) return { ok: false, code: 'not_found' };
  if (event.status !== 'published') return { ok: false, code: 'invalid_state' };

  event.status = 'cancelled';
  event.updatedAt = new Date(now).toISOString();
  let refunded = 0;
  let cancelled = 0;
  for (const ticket of store.state.tickets.filter((t) => t.eventId === event.id)) {
    if (ticket.status === 'confirmed') {
      ticket.status = 'refunded';
      refunded += 1;
    } else if (ticket.status === 'pending') {
      ticket.status = 'cancelled';
      cancelled += 1;
    }
  }
  store.save();
  return { ok: true, event, refunded, cancelled };
}

export function ticketsForUser(store, userId) {
  return store.state.tickets
    .filter((t) => t.userId === userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function ticketForApi(store, ticketId) {
  const ticket = store.state.tickets.find((t) => t.id === ticketId);
  if (!ticket) return null;
  return {
    ticketId: ticket.id,
    code: ticket.code,
    eventId: ticket.eventId,
    status: ticket.status,
    checkedIn: Boolean(ticket.checkedIn),
  };
}

export function eventForApi(store, event) {
  return {
    id: event.id,
    name: event.name,
    startsAt: event.startsAt,
    priceCents: event.priceCents,
    availableSeats: availableSeats(store, event),
  };
}

export const STATUS_LABELS = {
  pending: 'pendente',
  confirmed: 'confirmado',
  declined: 'recusado',
  cancelled: 'cancelado',
  refunded: 'estornado',
};

export const CHECKIN_MESSAGES = {
  invalid: 'Ingresso inválido para este evento',
  cancelled: 'Evento cancelado',
  not_confirmed: 'Ingresso não confirmado',
  used: 'Ingresso já utilizado',
  ok: 'Entrada liberada',
};
