const express = require('express');
const router = express.Router();
const { ProcessStorage } = require('../storage');
const { applyTransition, States } = require('../stateMachine');
const { logWithCorrelation } = require('../logger');
const { isCriticalDegradation } = require('../health');

const storage = new ProcessStorage();

router.post('/', async (req, res) => {
  const { processId, event, idempotencyKey, correlationId } = req.body;
  
  if (!processId || !event || !idempotencyKey || !correlationId) {
    return res.status(400).json({ 
      error: 'Missing required fields: processId, event, idempotencyKey, correlationId' 
    });
  }
  
  // Создаём или получаем процесс
  let processData = storage.get(processId);
  if (!processData) {
    processData = storage.create(processId);
    logWithCorrelation(correlationId, `Created new process`, { processId, initialState: States.NEW });
  }
  
  // Проверка идемпотентности
  if (storage.hasIdempotencyKey(processId, idempotencyKey)) {
    logWithCorrelation(correlationId, `Duplicate event ignored`, { processId, event, idempotencyKey });
    return res.status(200).json({
      processId,
      currentState: processData.state,
      event,
      idempotencyKey,
      correlationId,
      ignored: true
    });
  }
  
  // Проверка деградации
  if (isCriticalDegradation()) {
    logWithCorrelation(correlationId, `Warning: service degraded`, { processId });
  }
  
  // Выполняем переход
  const result = await applyTransition(
    processId, 
    processData.state, 
    event, 
    correlationId, 
    idempotencyKey, 
    processData.context
  );
  
  if (!result.ignored) {
    // Обновляем состояние
    storage.update(processId, {
      state: result.newState,
      context: result.newContext
    });
    storage.addIdempotencyKey(processId, idempotencyKey);
  }
  
  const updatedData = storage.get(processId);
  
  res.status(200).json({
    processId,
    previousState: processData.state,
    currentState: updatedData.state,
    event,
    idempotencyKey,
    correlationId,
    ignored: result.ignored || false,
    error: result.error || null
  });
});

module.exports = router;