// Repository over a JSON file (or memory for tests). Every route goes through this
// interface, so a MongoDB implementation can be swapped in without touching the routes.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';

const empty = () => ({ users: [], checkins: [], cases: [] });

export function newId(prefix) {
  return `${prefix}_${randomUUID().slice(0, 8)}`;
}

export function createStore({ file = null, initial = null } = {}) {
  let data =
    file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : structuredClone(initial ?? empty());

  function persist() {
    if (!file) return;
    mkdirSync(dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    writeFileSync(tmp, JSON.stringify(data, null, 2));
    renameSync(tmp, file); // atomic replace, so a crash never leaves half-written JSON
  }
  persist();

  return {
    users: () => data.users,
    getUser: (id) => data.users.find((u) => u.id === id) ?? null,

    listCheckins: (studentId) => data.checkins.filter((c) => c.studentId === studentId),
    addCheckin(checkin) {
      data.checkins.push(checkin);
      persist();
      return checkin;
    },

    listCases(filter = {}) {
      return data.cases.filter((c) =>
        Object.entries(filter).every(([k, v]) => v === undefined || c[k] === v),
      );
    },
    getCase: (id) => data.cases.find((c) => c.id === id) ?? null,
    addCase(c) {
      data.cases.push(c);
      persist();
      return c;
    },
    updateCase(id, patch) {
      const i = data.cases.findIndex((c) => c.id === id);
      if (i === -1) return null;
      data.cases[i] = { ...data.cases[i], ...patch, updatedAt: new Date().toISOString() };
      persist();
      return data.cases[i];
    },

    reset(next) {
      data = structuredClone(next);
      persist();
    },
  };
}
