import crypto from 'node:crypto';
import {
  currentUser,
  hasRole,
  hashPassword,
  signSession,
  verifyPassword,
} from './auth.js';
import {
  CHECKIN_MESSAGES,
  STATUS_LABELS,
  availableSeats,
  cancelEvent,
  checkIn,
  createEvent,
  createPurchase,
  getEvent,
  getOwnedEvent,
  listOwnedEvents,
  listShowcase,
  panel,
  publishEvent,
  ticketsForUser,
  updateEvent,
} from './domain.js';
import {
  datetimeLocal,
  escapeHtml,
  formatDateTime,
  logEvent,
  money,
  parseForm,
  readBody,
  redirect,
  sendHtml,
  serializeCookie,
} from './http.js';

const SESSION_COOKIE = 'catraca_session';
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

const EVENT_LABELS = {
  draft: 'rascunho',
  published: 'publicado',
  cancelled: 'cancelado',
};

function layout({ title, user, body, message = '', error = '' }) {
  const nav = user
    ? `<span class="who">${escapeHtml(user.name)} · ${user.role === 'organizer' ? 'organizador' : 'participante'}</span>
       ${user.role === 'organizer' ? '<a href="/organizer">Área do organizador</a>' : '<a href="/me/tickets">Meus ingressos</a>'}
       <form method="post" action="/logout" class="inline"><button type="submit" class="link">Sair</button></form>`
    : `<a href="/login">Entrar</a><a href="/signup">Criar conta</a>`;

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} — Catraca</title>
  <style>
    :root { --ink:#17202a; --muted:#667085; --line:#d0d5dd; --brand:#7c3aed; --bg:#f8f7fb; --ok:#067647; --bad:#b42318; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color:var(--ink); background:var(--bg); }
    header { display:flex; gap:1rem; align-items:center; flex-wrap:wrap; padding:1rem 1.25rem; background:#fff; border-bottom:1px solid var(--line); }
    header .brand { font-weight:800; letter-spacing:-.02em; color:var(--brand); text-decoration:none; margin-right:auto; }
    header a { color:var(--ink); text-decoration:none; }
    header a:hover { text-decoration:underline; }
    .who { color:var(--muted); font-size:.9rem; }
    main { max-width:980px; margin:0 auto; padding:1.5rem 1.25rem 4rem; }
    h1 { font-size:1.65rem; letter-spacing:-.02em; margin:.2rem 0 1rem; }
    h2 { font-size:1.15rem; margin:1.6rem 0 .6rem; }
    .card { background:#fff; border:1px solid var(--line); border-radius:12px; padding:1rem; margin:.7rem 0; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:.8rem; }
    .muted { color:var(--muted); }
    .pill { display:inline-block; font-size:.78rem; padding:.15rem .5rem; border-radius:999px; background:#f2f4f7; color:#344054; }
    .badge-ok { color:var(--ok); }
    .badge-bad { color:var(--bad); }
    label { display:block; font-size:.86rem; color:var(--muted); margin:.6rem 0 .2rem; }
    input, button { font:inherit; }
    input[type=text], input[type=email], input[type=password], input[type=number], input[type=datetime-local] {
      width:100%; padding:.55rem .65rem; border:1px solid var(--line); border-radius:8px; background:#fff;
    }
    button, .button { background:var(--brand); color:#fff; border:0; border-radius:8px; padding:.55rem .8rem; cursor:pointer; text-decoration:none; display:inline-block; }
    button.secondary { background:#fff; color:var(--ink); border:1px solid var(--line); }
    button.danger { background:var(--bad); }
    button.link { background:none; color:var(--ink); padding:0; text-decoration:underline; }
    form.inline { display:inline; }
    .row { display:flex; gap:.6rem; flex-wrap:wrap; align-items:center; }
    .flash { max-width:980px; margin:1rem auto 0; padding:.7rem 1rem; border-radius:8px; border:1px solid var(--line); background:#fff; }
    .flash.ok { border-color:#abefc6; background:#ecfdf3; color:#067647; }
    .flash.bad { border-color:#fecdca; background:#fef3f2; color:#b42318; }
    table { width:100%; border-collapse:collapse; background:#fff; }
    th, td { text-align:left; padding:.55rem .5rem; border-bottom:1px solid var(--line); font-size:.92rem; }
    th { color:var(--muted); font-weight:600; }
    .price { font-weight:700; }
    code { background:#f2f4f7; padding:.1rem .3rem; border-radius:4px; }
  </style>
</head>
<body>
  <header>
    <a class="brand" href="/">Catraca</a>
    ${nav}
  </header>
  ${message ? `<div class="flash ok">${escapeHtml(message)}</div>` : ''}
  ${error ? `<div class="flash bad">${escapeHtml(error)}</div>` : ''}
  <main>${body}</main>
</body>
</html>`;
}

function page(res, status, title, user, body, opts = {}) {
  sendHtml(res, status, layout({ title, user, body, ...opts }));
}

function notFound(res, user) {
  page(res, 404, 'Não encontrado', user, '<h1>Não encontrado</h1><p class="muted">O recurso pedido não existe ou não está disponível.</p>');
}

function forbidden(res, user) {
  page(res, 403, 'Acesso negado', user, '<h1>Acesso negado</h1><p class="muted">Você não tem permissão para acessar esta área.</p>');
}

function setSession(res, user, config) {
  const value = signSession(user.id, config.sessionSecret);
  return { 'Set-Cookie': serializeCookie(SESSION_COOKIE, value, { maxAge: SESSION_MAX_AGE }) };
}

function clearSession() {
  return { 'Set-Cookie': serializeCookie(SESSION_COOKIE, '', { maxAge: 0 }) };
}

function eventStatusLabel(status) {
  return EVENT_LABELS[status] || status;
}

function showcasePage(store, user) {
  const events = listShowcase(store);
  const cards = events.length
    ? events.map((event) => {
      const seats = availableSeats(store, event);
      return `<article class="card">
        <h2><a href="/events/${encodeURIComponent(event.id)}">${escapeHtml(event.name)}</a></h2>
        <p class="muted">${escapeHtml(formatDateTime(event.startsAt))} · ${escapeHtml(event.venue)}</p>
        <p class="price">${money(event.priceCents)}</p>
        <p>${seats > 0 ? `<span class="pill">${seats} vaga(s)</span>` : '<strong>Ingressos esgotados</strong>'}</p>
        <a class="button" href="/events/${encodeURIComponent(event.id)}">Ver evento</a>
      </article>`;
    }).join('')
    : '<p class="muted">Nenhum evento publicado ainda.</p>';
  return `<h1>Eventos</h1><div class="grid">${cards}</div>`;
}

function eventPage(store, user, event, opts = {}) {
  const seats = availableSeats(store, event);
  const soldOut = seats <= 0;
  let buy;
  if (soldOut) {
    buy = '<p class="badge-bad"><strong>Ingressos esgotados</strong></p>';
  } else if (hasRole(user, 'participant')) {
    buy = `<form method="post" action="/events/${encodeURIComponent(event.id)}/purchase">
      <label for="cardNumber">Número do cartão (16 dígitos)</label>
      <input id="cardNumber" name="cardNumber" inputmode="numeric" autocomplete="off" placeholder="4000000000000001" required>
      <div class="row" style="margin-top:.7rem"><button type="submit">Comprar ingresso</button></div>
    </form>`;
  } else if (user) {
    buy = '<p class="muted">Compras pela vitrine são feitas por participantes.</p>';
  } else {
    buy = '<p class="muted">Entre como participante para comprar.</p>';
  }

  return `<h1>${escapeHtml(event.name)}</h1>
    <div class="card">
      <p><strong>${escapeHtml(formatDateTime(event.startsAt))}</strong> · ${escapeHtml(event.venue)}</p>
      <p class="price">${money(event.priceCents)}</p>
      <p>${soldOut ? '<span class="badge-bad">Sem vagas</span>' : `<span class="pill">${seats} vaga(s) disponível(is)</span>`}</p>
      ${buy}
    </div>
    <p><a href="/">← Voltar para a vitrine</a></p>`;
}

function ticketsPage(store, user) {
  const tickets = ticketsForUser(store, user.id);
  if (!tickets.length) {
    return `<h1>Meus ingressos</h1><p class="muted">Você ainda não comprou ingressos.</p>`;
  }
  const rows = tickets.map((ticket) => {
    const event = getEvent(store, ticket.eventId);
    return `<tr>
      <td>${escapeHtml(event ? event.name : ticket.eventId)}</td>
      <td>${escapeHtml(STATUS_LABELS[ticket.status] || ticket.status)}</td>
      <td><code>${escapeHtml(ticket.code)}</code></td>
    </tr>`;
  }).join('');
  return `<h1>Meus ingressos</h1>
    <table>
      <thead><tr><th>Evento</th><th>Status</th><th>Código</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

function authPage(mode, error = '') {
  if (mode === 'signup') {
    return `<h1>Criar conta de participante</h1>
      <form method="post" action="/signup" class="card">
        <label for="name">Nome</label><input id="name" name="name" type="text" required>
        <label for="email">E-mail</label><input id="email" name="email" type="email" required>
        <label for="password">Senha</label><input id="password" name="password" type="password" required>
        <div class="row" style="margin-top:.8rem"><button type="submit">Criar conta</button></div>
      </form>
      <p class="muted">Já tem conta? <a href="/login">Entrar</a>.</p>`;
  }
  return `<h1>Entrar</h1>
    <form method="post" action="/login" class="card">
      <label for="email">E-mail</label><input id="email" name="email" type="email" required>
      <label for="password">Senha</label><input id="password" name="password" type="password" required>
      <div class="row" style="margin-top:.8rem"><button type="submit">Entrar</button></div>
    </form>
    <p class="muted">Ainda não tem conta? <a href="/signup">Criar conta de participante</a>.</p>`;
}

function organizerHome(store, user) {
  const events = listOwnedEvents(store, user.id);
  const rows = events.length
    ? events.map((event) => `<tr>
        <td><a href="/organizer/events/${encodeURIComponent(event.id)}">${escapeHtml(event.name)}</a></td>
        <td>${escapeHtml(eventStatusLabel(event.status))}</td>
        <td>${escapeHtml(formatDateTime(event.startsAt))}</td>
        <td>${availableSeats(store, event)}</td>
      </tr>`).join('')
    : '';
  return `<h1>Área do organizador</h1>
    <div class="row"><a class="button" href="/organizer/events/new">Criar evento</a></div>
    ${events.length ? `<table style="margin-top:1rem">
      <thead><tr><th>Evento</th><th>Status</th><th>Início</th><th>Vagas</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>` : '<p class="muted">Você ainda não tem eventos.</p>'}`;
}

function eventForm(event = {}, errors = []) {
  const errorHtml = errors.length
    ? `<div class="flash bad" style="margin:0 0 1rem">${errors.map((e) => `<div>${escapeHtml(e)}</div>`).join('')}</div>`
    : '';
  const price = event.priceCents !== undefined ? (event.priceCents / 100).toFixed(2) : '';
  return `${errorHtml}
    <label for="name">Nome</label><input id="name" name="name" type="text" value="${escapeHtml(event.name || '')}" required>
    <label for="startsAt">Data e hora de início</label><input id="startsAt" name="startsAt" type="datetime-local" value="${escapeHtml(datetimeLocal(event.startsAt))}" required>
    <label for="venue">Local</label><input id="venue" name="venue" type="text" value="${escapeHtml(event.venue || '')}" required>
    <label for="capacity">Lotação</label><input id="capacity" name="capacity" type="number" min="1" step="1" value="${escapeHtml(event.capacity ?? '')}" required>
    <label for="price">Preço (R$)</label><input id="price" name="price" type="number" min="0.01" step="0.01" value="${escapeHtml(price)}" required>`;
}

function managementPage(store, user, event, opts = {}) {
  const seats = availableSeats(store, event);
  const stats = panel(store, event.id);
  const message = opts.message || '';
  const error = opts.error || '';
  const errors = opts.errors || [];

  const editBlock = event.status === 'cancelled'
    ? '<p class="badge-bad"><strong>Evento cancelado.</strong> Não é possível editar nem republicar.</p>'
    : `<form method="post" action="/organizer/events/${encodeURIComponent(event.id)}/edit" class="card">
        ${eventForm(event, errors)}
        <div class="row" style="margin-top:.8rem"><button type="submit">Salvar alterações</button></div>
      </form>`;

  const actions = [];
  if (event.status === 'draft') {
    actions.push(`<form method="post" action="/organizer/events/${encodeURIComponent(event.id)}/publish" class="inline"><button type="submit">Publicar evento</button></form>`);
  }
  if (event.status === 'published') {
    actions.push(`<form method="post" action="/organizer/events/${encodeURIComponent(event.id)}/cancel" class="inline"><button type="submit" class="danger">Cancelar evento</button></form>`);
    actions.push(`<a class="button secondary" href="/events/${encodeURIComponent(event.id)}">Ver na vitrine</a>`);
  }

  const checkinBlock = event.status === 'published'
    ? `<h2>Check-in</h2>
       <form method="post" action="/organizer/events/${encodeURIComponent(event.id)}/checkin" class="card">
         <label for="code">Código do ingresso</label>
         <input id="code" name="code" type="text" autocomplete="off" required>
         <div class="row" style="margin-top:.7rem"><button type="submit">Validar check-in</button></div>
       </form>`
    : event.status === 'cancelled'
      ? `<h2>Check-in</h2><p class="badge-bad" data-testid="event-cancelled"><strong>Evento cancelado</strong></p>`
      : '';

  return `<h1>${escapeHtml(event.name)}</h1>
    <p><span class="pill">${escapeHtml(eventStatusLabel(event.status))}</span></p>
    ${message ? `<p class="badge-ok" data-testid="checkin-message"><strong>${escapeHtml(message)}</strong></p>` : ''}
    ${errors.length ? `<div class="flash bad" style="margin:0 0 1rem">${errors.map((e) => `<div>${escapeHtml(e)}</div>`).join('')}</div>` : ''}
    <div class="row">${actions.join(' ')}</div>

    <h2>Painel do evento</h2>
    <table class="card" data-testid="panel">
      <tbody>
        <tr><th>Confirmados</th><td data-testid="panel-confirmed">${stats.confirmed}</td></tr>
        <tr><th>Pendentes</th><td data-testid="panel-pending">${stats.pending}</td></tr>
        <tr><th>Check-ins</th><td data-testid="panel-checkins">${stats.checkIns}</td></tr>
        <tr><th>Vagas disponíveis</th><td data-testid="panel-available">${stats.availableSeats}</td></tr>
        <tr><th>Receita</th><td data-testid="panel-revenue">${money(stats.revenueCents)}</td></tr>
        <tr><th>Estornados</th><td data-testid="panel-refunded">${stats.refunded}</td></tr>
      </tbody>
    </table>

    <h2>Editar evento</h2>
    ${editBlock}

    ${checkinBlock}`;
}

function eventFromForm(form) {
  return {
    name: form.name,
    startsAt: form.startsAt,
    venue: form.venue,
    capacity: form.capacity,
    price: form.price,
  };
}

export async function handleWeb(req, res, ctx) {
  const { store, config, gateway, url } = ctx;
  const user = currentUser(req, store, config);
  const path = url.pathname;
  let form = {};
  if (req.method === 'POST') {
    const raw = await readBody(req);
    form = parseForm(raw);
  }

  if (req.method === 'GET' && path === '/') {
    return page(res, 200, 'Eventos', user, showcasePage(store, user));
  }

  if (req.method === 'GET' && path === '/signup') {
    return page(res, 200, 'Criar conta', user, authPage('signup'));
  }

  if (req.method === 'POST' && path === '/signup') {
    const name = String(form.name || '').trim();
    const email = String(form.email || '').trim().toLowerCase();
    const password = String(form.password || '');
    if (!name || !email || password.length < 6) {
      return page(res, 422, 'Criar conta', user, authPage('signup'), {
        error: 'Informe nome, e-mail válido e senha com pelo menos 6 caracteres.',
      });
    }
    if (store.state.users.some((u) => u.email === email)) {
      return page(res, 409, 'Criar conta', user, authPage('signup'), {
        error: 'Já existe uma conta com este e-mail.',
      });
    }
    const created = {
      id: `usr_${crypto.randomBytes(6).toString('hex')}`,
      name,
      email,
      passwordHash: hashPassword(password),
      role: 'participant',
      createdAt: new Date().toISOString(),
    };
    store.state.users.push(created);
    store.save();
    return redirect(res, '/', setSession(res, created, config));
  }

  if (req.method === 'GET' && path === '/login') {
    return page(res, 200, 'Entrar', user, authPage('login'));
  }

  if (req.method === 'POST' && path === '/login') {
    const email = String(form.email || '').trim().toLowerCase();
    const password = String(form.password || '');
    const found = store.state.users.find((u) => u.email === email);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      return page(res, 401, 'Entrar', user, authPage('login'), {
        error: 'E-mail ou senha inválidos.',
      });
    }
    return redirect(res, found.role === 'organizer' ? '/organizer' : '/', setSession(res, found, config));
  }

  if (req.method === 'POST' && path === '/logout') {
    return redirect(res, '/', clearSession());
  }

  let match = /^\/events\/([^/]+)$/.exec(path);
  if (req.method === 'GET' && match) {
    const event = getEvent(store, decodeURIComponent(match[1]));
    if (!event || event.status !== 'published') return notFound(res, user);
    return page(res, 200, event.name, user, eventPage(store, user, event));
  }

  match = /^\/events\/([^/]+)\/purchase$/.exec(path);
  if (req.method === 'POST' && match) {
    const event = getEvent(store, decodeURIComponent(match[1]));
    if (!event || event.status !== 'published') return notFound(res, user);
    if (!hasRole(user, 'participant')) {
      return redirect(res, '/login');
    }
    const result = createPurchase({
      store,
      gateway,
      eventId: event.id,
      buyerEmail: user.email,
      cardNumber: String(form.cardNumber || '').trim(),
      userId: user.id,
      channel: 'web',
      timeScale: config.gatewayTimeScale,
    });
    if (result.ok) {
      logEvent('purchase.created', { ticketId: result.ticket.id, eventId: event.id, channel: 'web' });
      return redirect(res, '/me/tickets');
    }
    if (result.code === 'sold_out') {
      return page(res, 409, event.name, user, eventPage(store, user, event), {
        error: 'Ingressos esgotados',
      });
    }
    if (result.code === 'invalid_request') {
      return page(res, 422, event.name, user, eventPage(store, user, event), {
        error: 'Número de cartão inválido: informe 16 dígitos.',
      });
    }
    return notFound(res, user);
  }

  if (req.method === 'GET' && path === '/me/tickets') {
    if (!hasRole(user, 'participant')) return forbidden(res, user);
    return page(res, 200, 'Meus ingressos', user, ticketsPage(store, user));
  }

  if (req.method === 'GET' && path === '/organizer') {
    if (!hasRole(user, 'organizer')) return forbidden(res, user);
    return page(res, 200, 'Área do organizador', user, organizerHome(store, user));
  }

  if (req.method === 'GET' && path === '/organizer/events/new') {
    if (!hasRole(user, 'organizer')) return forbidden(res, user);
    return page(res, 200, 'Criar evento', user, `<h1>Criar evento</h1>
      <form method="post" action="/organizer/events/new" class="card">${eventForm()}
        <div class="row" style="margin-top:.8rem"><button type="submit">Criar evento</button></div>
      </form>`);
  }

  if (req.method === 'POST' && path === '/organizer/events/new') {
    if (!hasRole(user, 'organizer')) return forbidden(res, user);
    const result = createEvent(store, user.id, eventFromForm(form));
    if (!result.ok) {
      return page(res, 422, 'Criar evento', user, `<h1>Criar evento</h1>
        <form method="post" action="/organizer/events/new" class="card">${eventForm(eventFromForm(form), result.errors)}
          <div class="row" style="margin-top:.8rem"><button type="submit">Criar evento</button></div>
        </form>`);
    }
    return redirect(res, `/organizer/events/${encodeURIComponent(result.event.id)}`);
  }

  match = /^\/organizer\/events\/([^/]+)$/.exec(path);
  if (req.method === 'GET' && match) {
    if (!hasRole(user, 'organizer')) return forbidden(res, user);
    const event = getOwnedEvent(store, decodeURIComponent(match[1]), user.id);
    if (!event) return notFound(res, user);
    return page(res, 200, event.name, user, managementPage(store, user, event));
  }

  match = /^\/organizer\/events\/([^/]+)\/edit$/.exec(path);
  if (req.method === 'POST' && match) {
    if (!hasRole(user, 'organizer')) return forbidden(res, user);
    const event = getOwnedEvent(store, decodeURIComponent(match[1]), user.id);
    if (!event) return notFound(res, user);
    const result = updateEvent(store, user.id, event.id, eventFromForm(form));
    if (!result.ok) {
      return page(res, 422, event.name, user, managementPage(store, user, event, {
        errors: result.errors || ['Não foi possível salvar o evento.'],
      }));
    }
    return redirect(res, `/organizer/events/${encodeURIComponent(event.id)}`);
  }

  match = /^\/organizer\/events\/([^/]+)\/publish$/.exec(path);
  if (req.method === 'POST' && match) {
    if (!hasRole(user, 'organizer')) return forbidden(res, user);
    const event = getOwnedEvent(store, decodeURIComponent(match[1]), user.id);
    if (!event) return notFound(res, user);
    const result = publishEvent(store, user.id, event.id);
    if (!result.ok) {
      return page(res, 409, event.name, user, managementPage(store, user, event, {
        error: 'Só um evento em rascunho pode ser publicado.',
      }));
    }
    return redirect(res, `/organizer/events/${encodeURIComponent(event.id)}`);
  }

  match = /^\/organizer\/events\/([^/]+)\/cancel$/.exec(path);
  if (req.method === 'POST' && match) {
    if (!hasRole(user, 'organizer')) return forbidden(res, user);
    const event = getOwnedEvent(store, decodeURIComponent(match[1]), user.id);
    if (!event) return notFound(res, user);
    const result = cancelEvent(store, user.id, event.id);
    if (!result.ok) {
      return page(res, 409, event.name, user, managementPage(store, user, event, {
        error: 'Só um evento publicado pode ser cancelado.',
      }));
    }
    logEvent('event.cancelled', {
      eventId: event.id,
      refunded: result.refunded,
      cancelled: result.cancelled,
    });
    return redirect(res, `/organizer/events/${encodeURIComponent(event.id)}`);
  }

  match = /^\/organizer\/events\/([^/]+)\/checkin$/.exec(path);
  if (req.method === 'POST' && match) {
    if (!hasRole(user, 'organizer')) return forbidden(res, user);
    const event = getOwnedEvent(store, decodeURIComponent(match[1]), user.id);
    if (!event) return notFound(res, user);
    const result = checkIn(store, event.id, user.id, form.code);
    if (result.reason === 'not_found') return notFound(res, user);
    logEvent('checkin', { eventId: event.id, result: result.reason });
    return page(res, 200, event.name, user, managementPage(store, user, event, {
      message: CHECKIN_MESSAGES[result.reason],
    }));
  }

  return notFound(res, user);
}
