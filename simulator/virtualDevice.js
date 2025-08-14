// simulator/virtualDevice.js

/**
 * Enhanced “virtual IoT device” simulation:
 *  - Simulates dynamic battery drain + charging cycles
 *  - Bundles temperature, humidity, battery voltage, and battery level into a single telemetry message
 *  - Introduces random sensor glitches (spikes or missing fields)
 *  - Publishes heartbeat/status messages
 *  - Supports SET_LEVEL and SET_CHARGE control commands
 *  - Uses QoS 1 for critical topics
 *  - Cleanly handles reconnects and shutdown
 */

const mqtt = require('mqtt');

// 1) Device identity—copy these from your dashboard’s “Add New Device” form
const DEVICE_ID = '88395b2a-50ee-4e74-aa09-ae56925bb8c0';
const AUTH_TOKEN = 'bf0e60b246059d5aaf15d3a4947ee1fc47efbffa530d07770b3ad057794203d5';

// 2) MQTT broker configuration—ensure this matches your backend
const MQTT_BROKER_URL = 'mqtt://localhost:1883';

// 3) Connect to MQTT (username/password as a token check fallback)
const client = mqtt.connect(MQTT_BROKER_URL, {
    username: DEVICE_ID,
    password: AUTH_TOKEN,
    reconnectPeriod: 5000, // try reconnecting every 5 seconds
});

// 4) Simulated hardware state
let batteryPercent = 80; // start around 80%
let isCharging = false; // not plugged in initially
let lastDrainTimestamp = Date.now();

// 5) Subscribe to control commands upon connect
client.on('connect', () => {
    console.log(`[VirtualDevice] ✅ Connected to ${MQTT_BROKER_URL} as ${DEVICE_ID}`);

    // Subscribe to control topic for SET_LEVEL and SET_CHARGE commands
    client.subscribe(`devices/${DEVICE_ID}/control`, { qos: 1 }, (err) => {
        if (err) {
            console.error('[VirtualDevice] ❌ Failed to subscribe to control topic', err);
        } else {
            console.log(`[VirtualDevice] 🎧 Subscribed to devices/${DEVICE_ID}/control`);
        }
    });

    // Kick off periodic loops
    startTelemetryLoop();
    startHeartbeatLoop();
});

// 6) Handle incoming control messages
client.on('message', (topic, messageBuffer) => {
    try {
        const payload = JSON.parse(messageBuffer.toString());
        console.log(`[VirtualDevice] 🔧 Control payload on ${topic}:`, payload);

        // If command is SET_LEVEL, override battery percent directly
        if (payload.command === 'SET_LEVEL' && typeof payload.level === 'number') {
            batteryPercent = Math.max(0, Math.min(100, payload.level));
            console.log(`[VirtualDevice] 🔋 Battery percent manually set → ${batteryPercent}%`);
            // Immediately publish battery update
            publishBatteryStatus();
        }
        // If command is SET_CHARGE, toggle charging state
        else if (payload.command === 'SET_CHARGE' && typeof payload.charge === 'boolean') {
            isCharging = payload.charge;
            console.log(`[VirtualDevice] 🔌 Charging state → ${isCharging ? 'ON' : 'OFF'}`);
            // Immediately publish updated battery status if plugging/unplugging
            publishBatteryStatus();
        } else {
            console.log('[VirtualDevice] ⚠️ Unknown control command:', payload);
        }
    } catch (e) {
        console.error('[VirtualDevice] ❌ Error parsing control message:', e);
    }
});

// 7) Main telemetry loop: every 5 seconds, send a “data magazine” with multiple readings
function startTelemetryLoop() {
    setInterval(() => {
        // Calculate how long since the last drain, to adjust batteryPercent
        const now = Date.now();
        const millisDiff = now - lastDrainTimestamp;
        lastDrainTimestamp = now;

        // Simulate battery drain (or charge) over time
        // If charging, increase by 0.05% per second; if not, decrease by 0.1% per second
        const changeRatePerMs = isCharging ? (0.05 / 1000) : (-0.1 / 1000);
        batteryPercent = Math.max(0, Math.min(100, batteryPercent + changeRatePerMs * millisDiff));

        // Simulate sensor readings
        const temperature = (20 + Math.random() * 10).toFixed(1); // 20.0 – 30.0 °C
        const humidity = (40 + Math.random() * 20).toFixed(1); // 40% – 60%
        const batteryVoltage = (3.7 + (batteryPercent / 100) * 0.5).toFixed(2);
        // e.g., Li-ion: 3.7V nominal + up to 0.5V variation based on charge

        // Occasionally inject a glitch: 1% chance to drop a field or spike
        let glitched = false;
        let telemetryPayload = {
            deviceId: DEVICE_ID,
            timestamp: now,
            readings: {
                temperature: parseFloat(temperature),
                humidity: parseFloat(humidity),
                batteryVoltage: parseFloat(batteryVoltage),
                batteryPercent: parseFloat(batteryPercent.toFixed(1)),
            },
        };

        if (Math.random() < 0.01) {
            glitched = true;
            const glitchType = Math.random();
            if (glitchType < 0.5) {
                // Remove humidity field
                delete telemetryPayload.readings.humidity;
                console.log('[VirtualDevice] 🚨 Glitch: humidity field omitted.');
            } else {
                // Spike temperature by +20°C for a single reading
                telemetryPayload.readings.temperature += 20;
                console.log('[VirtualDevice] 🚨 Glitch: temperature spike!');
            }
        }

        // Publish the telemetry “magazine” to a dedicated topic
        client.publish(
            `devices/${DEVICE_ID}/telemetry`,
            JSON.stringify(telemetryPayload), { qos: 1, retain: false },
            (err) => {
                if (err) console.error('[VirtualDevice] ❌ Telemetry publish error:', err);
                else console.log(`[VirtualDevice] 📡 Published telemetry${glitched ? ' (with glitch)' : ''}`);
            }
        );

        // Also publish battery status separately for dashboards that only care about battery
        publishBatteryStatus();
    }, 5000);
}

// 8) Heartbeat/status loop: every 30 seconds, announce it’s alive and give a summary
function startHeartbeatLoop() {
    setInterval(() => {
        const statusPayload = {
            deviceId: DEVICE_ID,
            timestamp: Date.now(),
            status: {
                batteryPercent: parseFloat(batteryPercent.toFixed(1)),
                isCharging,
                uptimeMs: process.uptime() * 1000,
                firmwareVersion: '1.0.3', // bump this as needed
            },
        };
        client.publish(
            `devices/${DEVICE_ID}/status`,
            JSON.stringify(statusPayload), { qos: 1, retain: false },
            (err) => {
                if (err) console.error('[VirtualDevice] ❌ Status publish error:', err);
                else console.log('[VirtualDevice] 💓 Heartbeat sent');
            }
        );
    }, 30000); // every 30 seconds
}

// 9) Publish current battery status on demand
function publishBatteryStatus() {
    const payload = JSON.stringify({
        deviceId: DEVICE_ID,
        timestamp: Date.now(),
        level: parseFloat(batteryPercent.toFixed(1)),
        healthStatus: batteryPercent > 20 ? 'OK' : 'LOW',
        isCharging,
    });

    client.publish(
        `devices/${DEVICE_ID}/battery`,
        payload, { qos: 1, retain: false },
        (err) => {
            if (err) console.error('[VirtualDevice] ❌ Battery publish error:', err);
            else console.log(`[VirtualDevice] 🔋 Battery update → ${batteryPercent.toFixed(1)}%`);
        }
    );
}

// 10) Handle errors/reconnects gracefully
client.on('error', (err) => {
    console.error('[VirtualDevice] ⚠️ MQTT error:', err);
    // The client will automatically try to reconnect (due to reconnectPeriod)
});

client.on('reconnect', () => {
    console.log('[VirtualDevice] 🔄 Attempting to reconnect...');
});

// 11) Clean exit on Ctrl+C (SIGINT)
process.on('SIGINT', () => {
    console.log('\n[VirtualDevice] 🛑 Shutting down gracefully...');
    client.end(true, () => {
        console.log('[VirtualDevice] Disconnected from broker. Goodbye!');
        process.exit(0);
    });
});