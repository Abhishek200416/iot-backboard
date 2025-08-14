const express = require('express');
const router = express.Router();
const { controlBattery } = require('../controllers/controlController');

// POST /api/control/battery
router.post('/battery', controlBattery);

module.exports = router;