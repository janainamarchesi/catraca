import path from 'node:path';

function intEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

export const DEFAULTS = {
  port: 3000,
  dataDir: path.resolve('data'),
  partnerKey: 'catraca-partner-key',
  sessionSecret: 'catraca-dev-session-secret',
  gatewayTimeScale: 1,
  seed: {
    organizerA: {
      name: 'Organizador A',
      email: 'orga@catraca.test',
      password: 'catraca123',
    },
    organizerB: {
      name: 'Organizador B',
      email: 'orgb@catraca.test',
      password: 'catraca123',
    },
    participant: {
      name: 'Participante da Seed',
      email: 'ana@catraca.test',
      password: 'catraca123',
    },
  },
};

export function loadConfig(overrides = {}) {
  return {
    ...DEFAULTS,
    ...overrides,
    port: overrides.port ?? intEnv('PORT', DEFAULTS.port),
    dataDir: overrides.dataDir ?? (process.env.DATA_DIR
      ? path.resolve(process.env.DATA_DIR)
      : DEFAULTS.dataDir),
    partnerKey: overrides.partnerKey ?? (process.env.PARTNER_API_KEY || DEFAULTS.partnerKey),
    sessionSecret: overrides.sessionSecret ?? (process.env.SESSION_SECRET || DEFAULTS.sessionSecret),
    gatewayTimeScale: overrides.gatewayTimeScale ?? intEnv('GATEWAY_TIME_SCALE', DEFAULTS.gatewayTimeScale),
    seed: overrides.seed ?? DEFAULTS.seed,
  };
}
