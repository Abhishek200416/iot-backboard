// backend/services/mqttService.js
const mqtt = require('mqtt');
const { SensorData, Device, BatteryStatus } = require('../models');
const parseTopic = topic => {
    // e.g., topic = "devices/<deviceId>/sensor" or "devices/<deviceId>/battery"
    const parts = topic.split('/');
    return { deviceId: parts[1], kind: parts[2] };
};

let client;

function startMqtt() {
    const brokerUrl = process.env.MQTT_BROKER_URL; // e.g. "mqtt://localhost"
    const options = {
        port: parseInt(process.env.MQTT_BROKER_PORT) || 1883,
        // Add username/password if needed
    };

    client = mqtt.connect(brokerUrl, options);

    client.on('connect', () => {
        console.log('🔌 Connected to MQTT broker');
        client.subscribe('devices/+/sensor');
        client.subscribe('devices/+/battery');
    });

    client.on('message', async(topic, payload) => {
        try {
            console.log(`🛑 [MQTT RX] topic="${topic}" payload="${payload.toString()}"`);
            const json = JSON.parse(payload.toString());
            const { deviceId, kind } = parseTopic(topic);
            if (kind === 'sensor') {
                // Expect payload e.g. { readingType: "temperature", value: 23.5, timestamp: 123456789 }
                await SensorData.create({
                    deviceId,
                    readingType: json.readingType,
                    value: json.value,
                    timestamp: json.timestamp ? new Date(json.timestamp) : new Date()
                });
                // Emit over Socket.io so the frontend sees it live
                io.emit('sensorData', { deviceId, ...json });
            } else if (kind === 'battery') {
                // Expect payload e.g. { level: 85, healthStatus: "OK", timestamp: 123456789 }
                await BatteryStatus.create({
                    deviceId,
                    level: json.level,
                    healthStatus: json.healthStatus,
                    timestamp: json.timestamp ? new Date(json.timestamp) : new Date()
                });
                io.emit('batteryStatus', { deviceId, ...json });
            }
        } catch (err) {
            console.error('Error processing MQTT message:', err);
        }
    });
}

module.exports = { startMqtt, mqttClient: () => client };