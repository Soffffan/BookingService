function logWithCorrelation(correlationId, message, extra = {}) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    correlationId,
    message,
    ...extra
  };
  console.log(JSON.stringify(logEntry));
}

module.exports = { logWithCorrelation };