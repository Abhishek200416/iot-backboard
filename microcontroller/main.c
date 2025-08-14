// microcontroller/main.c

#include <stdio.h>
#include <string.h>
#include <stdlib.h>
#include <stdint.h>
#include <time.h>

// Include your board’s Wi-Fi + MQTT libraries here.
// For example, if you’re on an ESP32 with ESP-IDF, you’d include "esp_wifi.h", "mqtt_client.h", etc.
// We’ll pseudocode the sequence for educational purposes.

#include "wifi_config.h"
#include "mqtt_config.h"

// Pseudocode: Replace these with your MCU’s actual Wi-Fi and MQTT APIs:
int wifi_connect(const char* ssid, const char* password) {
    printf("🔌 Connecting to Wi-Fi SSID: %s\n", ssid);
    // Simulate success:
    return 0;
}

int mqtt_publish(const char* topic, const char* message) {
    printf("📝 Publishing to [%s]: %s\n", topic, message);
    // Simulate success:
    return 0;
}

int mqtt_connect(const char* brokerUrl, int port) {
    printf("☁️ Connecting to MQTT broker %s:%d\n", brokerUrl, port);
    // Simulate success:
    return 0;
}

void delay_ms(int ms) {
    // Block for simplicity. Replace with your MCU’s delay function.
    struct timespec ts;
    ts.tv_sec  = ms / 1000;
    ts.tv_nsec = (ms % 1000) * 1000000;
    nanosleep(&ts, NULL);
}

int main(void) {
    // 1) Bring up Wi-Fi
    if (wifi_connect(WIFI_SSID, WIFI_PASSWORD) != 0) {
        printf("❌ Wi-Fi connection failed\n");
        return -1;
    }
    printf("✅ Wi-Fi connected\n");

    // 2) Connect to MQTT
    if (mqtt_connect(MQTT_BROKER_URL, MQTT_BROKER_PORT) != 0) {
        printf("❌ MQTT connection failed\n");
        return -1;
    }
    printf("✅ MQTT connected\n");

    // 3) Construct a dummy sensor payload (JSON string)
    char payload[128];
    sprintf(payload,
      "{\"readingType\":\"temperature\",\"value\":%.1f,\"timestamp\":%ld}",
      22.5,
      time(NULL)
    );

    // 4) Publish to 'devices/<DEVICE_ID>/sensor'
    char topic[64];
    sprintf(topic, "devices/%s/sensor", DEVICE_ID);

    if (mqtt_publish(topic, payload) != 0) {
      printf("❌ Failed to publish sensor data\n");
      return -1;
    }
    printf("✅ Dummy sensor message published\n");

    // 5) Enter a loop or sleep (for actual firmware, you’d loop forever)
    while (1) {
      // Here you’d read real sensors, publish repeatedly, and subscribe to control topic
      delay_ms(10000);
    }

    return 0;
}
