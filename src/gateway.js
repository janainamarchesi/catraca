const RULES = [
  { last4: '0001', approved: true, minMs: 2000, maxMs: 5000 },
  { last4: '0002', approved: false, minMs: 2000, maxMs: 5000 },
  { last4: '0003', approved: true, minMs: 30000, maxMs: 40000 },
  { last4: '0004', approved: false, minMs: 30000, maxMs: 40000 },
];

export function gatewayDecision(cardNumber) {
  const last4 = String(cardNumber).slice(-4);
  const rule = RULES.find((r) => r.last4 === last4);
  if (rule) return { approved: rule.approved, minMs: rule.minMs, maxMs: rule.maxMs };
  return { approved: false, minMs: 2000, maxMs: 5000 };
}

export function scheduleGateway(cardNumber, callback, options = {}) {
  const decision = gatewayDecision(cardNumber);
  const scale = Number.isFinite(options.timeScale) && options.timeScale > 0
    ? options.timeScale
    : 1;
  const span = decision.maxMs - decision.minMs;
  const delay = (decision.minMs + Math.random() * span) * scale;
  const timer = setTimeout(() => callback(decision.approved), delay);
  if (options.unref) timer.unref();
  return { timer, delayMs: delay, approved: decision.approved };
}
