# microcontroller/Makefile

CC = gcc              # for simulation. Replace with your MCU’s cross-compiler (e.g., xtensa-esp32-elf-gcc)
CFLAGS = -I./config -I./sensors -I./battery_control -I./libs
LDFLAGS =

SOURCES = main.c \
          sensors/sensor.c \
          battery_control/battery.c \
          libs/mqtt_client.c \
          libs/wifi_driver.c

TARGET = firmware.elf

all:
	$(CC) $(CFLAGS) -o $(TARGET) $(SOURCES) $(LDFLAGS)

clean:
	del $(TARGET)
