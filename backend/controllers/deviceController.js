// backend/controllers/deviceController.js
const { Device } = require('../models');
const { randomBytes } = require('crypto');

/**
 * POST /api/devices/register
 * Body: { name: string }
 * Response: { deviceId: string, authToken: string }
 */
async function registerDevice(req, res, next) {
    try {
        const { name } = req.body;
        if (!name || name.trim() === '') {
            return res.status(400).json({ error: 'Device name is required.' });
        }

        // 1) Generate a strong random authToken (32 bytes → hex string)
        const authToken = randomBytes(32).toString('hex');

        // 2) Create a new Device row; Sequelize auto‐generates a UUIDv4 for id
        const newDevice = await Device.create({ name: name.trim(), authToken });

        // 3) Return both codes to the frontend
        return res.status(201).json({
            deviceId: newDevice.id,
            authToken: newDevice.authToken
        });
    } catch (err) {
        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(500).json({ error: 'Auth token collision, please try again.' });
        }
        next(err);
    }
}

/**
 * GET /api/devices
 * Response: Array of all devices (id, name, status, createdAt)
 */
async function listDevices(req, res, next) {
    try {
        const devices = await Device.findAll({
            attributes: ['id', 'name', 'status', 'createdAt']
        });
        return res.json(devices);
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/devices/:id
 * Response: { id, name, status, createdAt, updatedAt, authToken }
 */
async function getDeviceById(req, res, next) {
    try {
        const { id } = req.params;
        const device = await Device.findByPk(id, {
            attributes: ['id', 'name', 'status', 'createdAt', 'updatedAt', 'authToken']
        });
        if (!device) {
            return res.status(404).json({ error: 'Device not found.' });
        }
        return res.json(device);
    } catch (err) {
        next(err);
    }
}

/**
 * DELETE /api/devices/:id
 * Response: { message: "Device deleted" }
 */
async function deleteDevice(req, res, next) {
    try {
        const { id } = req.params;
        const device = await Device.findByPk(id);
        if (!device) {
            return res.status(404).json({ error: 'Device not found.' });
        }
        await device.destroy();
        return res.json({ message: 'Device deleted' });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    registerDevice,
    listDevices,
    getDeviceById,
    deleteDevice
};
