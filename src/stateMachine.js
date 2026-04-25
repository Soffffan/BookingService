const { States } = require('./states');
const { metrics } = require('./metrics');
const { logWithCorrelation } = require('./logger');
const { compensateBooking } = require('./compensation');
const {
  stepAcceptApplication,
  stepBookResource,
  stepIssueAccess,
  stepComplete
} = require('./steps');

async function applyTransition(processId, currentState, event, correlationId, idempotencyKey, context) {
  logWithCorrelation(correlationId, `Applying transition`, { processId, currentState, event });
  
  let newState = currentState;
  let newContext = { ...context };
  let transitionOk = false;
  
  try {
    switch (currentState) {
      case States.NEW:
        if (event === 'ПринятьЗаявку') {
          newContext = await stepAcceptApplication(processId, correlationId, newContext);
          newState = States.APPLY_RECEIVED;
          transitionOk = true;
        }
        break;
        
      case States.APPLY_RECEIVED:
        if (event === 'Забронировать') {
          newContext = await stepBookResource(processId, correlationId, newContext);
          newState = States.BOOKED;
          transitionOk = true;
        }
        break;
        
      case States.BOOKED:
        if (event === 'ВыдатьДоступ') {
          newContext = await stepIssueAccess(processId, correlationId, newContext);
          newState = States.ACCESS_ISSUED;
          transitionOk = true;
        }
        break;
        
      case States.ACCESS_ISSUED:
        if (event === 'Завершить') {
          newContext = await stepComplete(processId, correlationId, newContext);
          newState = States.COMPLETED;
          transitionOk = true;
        }
        break;
        
      case States.ERROR:
        if (event === 'Компенсировать') {
          await compensateBooking(processId, correlationId, newContext);
          newState = States.COMPENSATED;
          transitionOk = true;
        }
        break;
    }
    
    if (transitionOk) {
      metrics.recordSuccess();
      logWithCorrelation(correlationId, `Transition success`, { from: currentState, to: newState, processId });
      return { newState, newContext, ignored: false };
    } else {
      metrics.recordError();
      logWithCorrelation(correlationId, `Invalid transition`, { from: currentState, event, processId });
      return { newState: currentState, context, ignored: false, error: 'invalid_transition' };
    }
    
  } catch (err) {
    // Сбой на шаге — компенсация для BOOKED → ВыдатьДоступ
    metrics.recordError();
    logWithCorrelation(correlationId, `Step failed, initiating compensation`, { processId, step: event, error: err.message });
    
    if (currentState === States.BOOKED && event === 'ВыдатьДоступ') {
      await compensateBooking(processId, correlationId, newContext);
      newState = States.COMPENSATED;
      return { newState, newContext: { ...context, compensationDone: true }, ignored: false };
    } else {
      return { newState: States.ERROR, context, ignored: false, error: err.message };
    }
  }
}

module.exports = { applyTransition, States };