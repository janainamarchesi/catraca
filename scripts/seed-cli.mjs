import { loadConfig } from '../src/config.js';
import { seed } from '../src/seed.js';
import { createStore } from '../src/store.js';

const config = loadConfig();
const store = createStore(config.dataDir);
const created = seed(store, config);
console.log(JSON.stringify({
  dataDir: config.dataDir,
  created,
  users: store.state.users.map((u) => ({ email: u.email, role: u.role })),
}, null, 2));
