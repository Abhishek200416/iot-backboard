const { SensorData, BatteryStatus } = require('../models');

// GET /api/data/sensor/:deviceId — returns last N sensor datapoints
async function getSensorData(req, res, next) {
    try {
        const { deviceId } = req.params;
        const { limit = 50 } = req.query;
        const data = await SensorData.findAll({
            where: { deviceId },
            order: [
                ['timestamp', 'DESC']
            ],
            limit: parseInt(limit),
        });
        res.json(data);
    } catch (err) {
        next(err);
    }
}

// GET /api/data/battery/:deviceId — returns last N battery status entries
async function getBatteryData(req, res, next) {
    try {
        const { deviceId } = req.params;
        const { limit = 50 } = req.query;
        const data = await BatteryStatus.findAll({
            where: { deviceId },
            order: [
                ['timestamp', 'DESC']
            ],
            limit: parseInt(limit),
        });
        res.json(data);
    } catch (err) {
        next(err);
    }
}

module.exports = { getSensorData, getBatteryData };