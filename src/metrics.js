class MetricsCollector {
  constructor() {
    this.transitionsSuccess = 0;
    this.transitionsError = 0;
    this.duplicateEvents = 0;
    this.compensations = 0;
    this.stepLatenciesMs = []; // max 1000 items
  }

  recordSuccess() {
    this.transitionsSuccess++;
  }

  recordError() {
    this.transitionsError++;
  }

  recordDuplicate() {
    this.duplicateEvents++;
  }

  recordCompensation() {
    this.compensations++;
  }

  recordLatency(stepName, durationMs) {
    this.stepLatenciesMs.push({
      step: stepName,
      duration: durationMs,
      timestamp: Date.now()
    });
    if (this.stepLatenciesMs.length > 1000) {
      this.stepLatenciesMs.shift();
    }
  }

  getMetrics(totalProcesses = 0) {
    return {
      transitionsSuccess: this.transitionsSuccess,
      transitionsError: this.transitionsError,
      duplicateEvents: this.duplicateEvents,
      compensations: this.compensations,
      recentLatencies: this.stepLatenciesMs.slice(-20),
      totalProcesses: totalProcesses
    };
  }
}

// Создаём и экспортируем единственный экземпляр
const metrics = new MetricsCollector();

module.exports = { 
  metrics,
  MetricsCollector
};