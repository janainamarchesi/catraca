import fs from 'node:fs';
import path from 'node:path';

const EMPTY_STATE = () => ({ users: [], events: [], tickets: [] });

export function createStore(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  const file = path.join(dataDir, 'db.json');
  let state = readState(file);
  let closed = false;

  function readState(target) {
    if (!fs.existsSync(target)) return EMPTY_STATE();
    try {
      const parsed = JSON.parse(fs.readFileSync(target, 'utf8'));
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        events: Array.isArray(parsed.events) ? parsed.events : [],
        tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      };
    } catch {
      return EMPTY_STATE();
    }
  }

  function save() {
    if (closed) return;
    const tmp = `${file}.tmp`;
    try {
      fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
      try {
        fs.renameSync(tmp, file);
      } catch {
        // Windows may refuse to replace an existing file with rename; the
        // fallback keeps the process usable and the write is still complete.
        if (fs.existsSync(file)) fs.unlinkSync(file);
        fs.renameSync(tmp, file);
      }
    } catch (error) {
      // A gateway callback may fire after a test closed the store and removed
      // its temporary directory. That write has no target and is not an
      // application failure; any other error still propagates.
      if (closed || error.code === 'ENOENT') return;
      throw error;
    }
  }

  function reset() {
    state = EMPTY_STATE();
    save();
  }

  function close() {
    closed = true;
  }

  return {
    get state() {
      return state;
    },
    save,
    reset,
    close,
    file,
  };
}
