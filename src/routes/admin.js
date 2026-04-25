const express = require('express');
const router = express.Router();
const { setCriticalDegradation } = require('../health');
const { setFailAccessStep, enableFailAccessStep, disableFailAccessStep } = require('../steps');
const { getCompensationLog } = require('../compensation');

router.post('/degrade', (req, res) => {
  setCriticalDegradation(true);
  res.json({ ok: true, criticalDegradation: true });
});

router.post('/recover', (req, res) => {
  setCriticalDegradation(false);
  res.json({ ok: true, criticalDegradation: false });
});

// Включить сбой на следующем вызове ВыдатьДоступ
router.post('/enable-fail', (req, res) => {
  enableFailAccessStep();
  res.json({ ok: true, message: 'Fail enabled for next Access step' });
});

// Отключить сбой (для успешного сценария)
router.post('/disable-fail', (req, res) => {
  disableFailAccessStep();
  res.json({ ok: true, message: 'Fail disabled' });
});

// Установить конкретное значение
router.post('/set-fail-flag', (req, res) => {
  const { fail } = req.body;
  setFailAccessStep(fail);
  res.json({ ok: true, failEnabled: fail });
});

router.get('/compensation-log', (req, res) => {
  res.json(getCompensationLog());
});

module.exports = router;