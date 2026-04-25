const { logWithCorrelation } = require('./logger');
const { metrics } = require('./metrics');

const compensationLog = [];

async function compensateBooking(processId, correlationId, context) {
  logWithCorrelation(correlationId, `Executing compensation for booking`, { processId, context });
  
  // Имитация отмены брони
  await new Promise(resolve => setTimeout(resolve, 50));
  
  metrics.recordCompensation();
  compensationLog.push({ processId, correlationId, timestamp: Date.now(), context });
  
  logWithCorrelation(correlationId, `Compensation completed`, { processId });
  return true;
}

function getCompensationLog() {
  return compensationLog;
}

module.exports = { compensateBooking, getCompensationLog };