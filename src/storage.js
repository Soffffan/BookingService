const { States } = require('./states');

class ProcessStorage {
  constructor() {
    this.processes = new Map(); // processId -> { state, context, idempotencyKeys }
  }

  get(processId) {
    return this.processes.get(processId);
  }

  create(processId) {
    if (!this.processes.has(processId)) {
      this.processes.set(processId, {
        state: States.NEW,
        context: {},
        idempotencyKeys: new Set()
      });
    }
    return this.processes.get(processId);
  }

  update(processId, data) {
    const existing = this.processes.get(processId);
    if (existing) {
      Object.assign(existing, data);
      this.processes.set(processId, existing);
    }
    return this.processes.get(processId);
  }

  hasIdempotencyKey(processId, idempotencyKey) {
    const process = this.processes.get(processId);
    return process ? process.idempotencyKeys.has(idempotencyKey) : false;
  }

  addIdempotencyKey(processId, idempotencyKey) {
    const process = this.processes.get(processId);
    if (process) {
      process.idempotencyKeys.add(idempotencyKey);
      return true;
    }
    return false;
  }

  size() {
    return this.processes.size;
  }
}

module.exports = { ProcessStorage };