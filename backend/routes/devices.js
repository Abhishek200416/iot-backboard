// backend/routes/devices.js
const express = require('express');
const router = express.Router();
const {
    registerDevice,
    listDevices,
    getDeviceById,
    deleteDevice
} = require('../controllers/deviceController');

// POST /api/devices/register
router.post('/register', registerDevice);

// GET /api/devices
router.get('/', listDevices);

// GET /api/devices/:id       <-- "Read"
router.get('/:id', getDeviceById);

// DELETE /api/devices/:id    <-- "Delete"
router.delete('/:id', deleteDevice);

module.exports = router;
