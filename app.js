const express = require('express');
const processRoutes = require('./src/routes/process');
const adminRoutes = require('./src/routes/admin');
const { setupHealthRoutes } = require('./src/health');
const { metrics } = require('./src/metrics');
const { ProcessStorage } = require('./src/storage');

const app = express();
app.use(express.json());

// Маршруты
app.use('/process-event', processRoutes);
app.use('/admin', adminRoutes);
setupHealthRoutes(app);

// Эндпоинт метрик
app.get('/metrics', (req, res) => {
  const storage = new ProcessStorage();
  const totalProcesses = storage.size();
  res.json(metrics.getMetrics(totalProcesses));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Booking service running on port ${PORT}`);
});