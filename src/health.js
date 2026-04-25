let criticalDegradation = false;

function setupHealthRoutes(app) {
  // Liveness - всегда успешен
  app.get('/health/live', (req, res) => {
    res.status(200).json({ status: 'alive' });
  });

  // Readiness - зависит от флага деградации
  app.get('/health/ready', (req, res) => {
    if (criticalDegradation) {
      return res.status(503).json({ status: 'not ready', reason: 'critical degradation' });
    }
    res.status(200).json({ status: 'ready' });
  });
}

function setCriticalDegradation(flag) {
  criticalDegradation = flag;
}

function isCriticalDegradation() {
  return criticalDegradation;
}

module.exports = { setupHealthRoutes, setCriticalDegradation, isCriticalDegradation };