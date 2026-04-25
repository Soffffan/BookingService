const { metrics } = require('./metrics');
const { logWithCorrelation } = require('./logger');

// Флаг для имитации сбоя на шаге ВыдатьДоступ
// true = следующий вызов ВыдатьДоступ упадёт
// false = ВыдатьДоступ работает нормально
let shouldFailAccessStep = true;

// Флаг для ручного управления
let manualFailControl = false;

function setFailAccessStep(flag) {
  manualFailControl = true;
  shouldFailAccessStep = flag;
  console.log(`[STEPS] Manual fail control set to: ${flag}`);
}

function enableFailAccessStep() {
  manualFailControl = false;
  shouldFailAccessStep = true;
  console.log(`[STEPS] Fail enabled for next Access step`);
}

function disableFailAccessStep() {
  manualFailControl = true;
  shouldFailAccessStep = false;
  console.log(`[STEPS] Fail disabled`);
}

async function stepAcceptApplication(processId, correlationId, context) {
  const start = Date.now();
  logWithCorrelation(correlationId, `Step: ПринятьЗаявку started`, { processId });
  await new Promise(resolve => setTimeout(resolve, 100));
  metrics.recordLatency('ПринятьЗаявку', Date.now() - start);
  return { ...context, applicationAccepted: true };
}

async function stepBookResource(processId, correlationId, context) {
  const start = Date.now();
  logWithCorrelation(correlationId, `Step: Забронировать started`, { processId });
  await new Promise(resolve => setTimeout(resolve, 100));
  metrics.recordLatency('Забронировать', Date.now() - start);
  return { ...context, bookingConfirmed: true, bookingId: `book_${processId}` };
}

async function stepIssueAccess(processId, correlationId, context) {
  const start = Date.now();
  logWithCorrelation(correlationId, `Step: ВыдатьДоступ started`, { processId });
  await new Promise(resolve => setTimeout(resolve, 100));
  
  // Проверяем, должен ли быть сбой
  if (shouldFailAccessStep) {
    logWithCorrelation(correlationId, `Step: ВыдатьДоступ FAILED (simulated)`, { processId });
    if (!manualFailControl) {
      shouldFailAccessStep = false;
      console.log(`[STEPS] Auto-disabled fail after failure`);
    }
    throw new Error('Simulated failure on IssueAccess step');
  }
  
  metrics.recordLatency('ВыдатьДоступ', Date.now() - start);
  logWithCorrelation(correlationId, `Step: ВыдатьДоступ SUCCESS`, { processId });
  return { ...context, accessIssued: true, accessCode: `code_${processId}` };
}

async function stepComplete(processId, correlationId, context) {
  const start = Date.now();
  logWithCorrelation(correlationId, `Step: Завершить started`, { processId });
  await new Promise(resolve => setTimeout(resolve, 80));
  metrics.recordLatency('Завершить', Date.now() - start);
  return { ...context, completed: true };
}

module.exports = {
  stepAcceptApplication,
  stepBookResource,
  stepIssueAccess,
  stepComplete,
  setFailAccessStep,
  enableFailAccessStep,
  disableFailAccessStep
};