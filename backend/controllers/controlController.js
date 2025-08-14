// backend/controllers/controlController.js
const { mqttClient } = require('../services/mqttService');

/**
 * POST /api/control/battery
 * Body: { deviceId: string, command: string, level?: number }
 *   - command: "ON"  → set level = 100
 *   - command: "OFF" → set level = 0
 *   - command: "SET_LEVEL" → require a numeric "level" 0–100
 */
async function controlBattery(req, res, next) {
    try {
        const { deviceId, command, level } = req.body;
        if (!deviceId || !command) {
            return res.status(400).json({ error: 'deviceId and command are required' });
        }

        let payloadObj = { command, timestamp: Date.now() };

        if (command === 'SET_LEVEL') {
            if (typeof level !== 'number' || level < 0 || level > 100) {
                return res.status(400).json({ error: 'level must be a number between 0 and 100' });
            }
            payloadObj.level = level;
        } else if (command === 'ON') {
            payloadObj.level = 100;
        } else if (command === 'OFF') {
            payloadObj.level = 0;
        } else {
            return res.status(400).json({ error: `Unknown command: ${command}` });
        }

        const topic = `devices/${deviceId}/control`;
        const payload = JSON.stringify(payloadObj);

        mqttClient().publish(topic, payload, (err) => {
            if (err) {
                return next(err);
            }
            return res.json({ message: 'Command sent', topic, payload });
        });
    } catch (err) {
        next(err);
    }
}

module.exports = { controlBattery };
