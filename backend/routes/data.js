const express = require('express');
const router = express.Router();
const { getSensorData, getBatteryData } = require('../controllers/dataController');

// GET /api/data/sensor/:deviceId
router.get('/sensor/:deviceId', getSensorData);

// GET /api/data/battery/:deviceId
router.get('/battery/:deviceId', getBatteryData);

module.exports = router;