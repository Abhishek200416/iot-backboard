// microcontroller/config/mqtt_config.h
#ifndef MQTT_CONFIG_H
#define MQTT_CONFIG_H

#define MQTT_BROKER_URL  "mqtt://localhost"   // or your actual broker URL
#define MQTT_BROKER_PORT 1883
#define DEVICE_ID        "test-device-0001"   // we’ll override this once we register
#define AUTH_TOKEN       "test-token-abc123"  // override this with the token from the backend

#endif // MQTT_CONFIG_H
