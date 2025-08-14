// mobile-app/App.js
import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, FlatList, TextInput } from 'react-native';
import axios from 'axios';
import io from 'socket.io-client';

const API_URL = 'http://localhost:5000';

export default function App() {
    const [devices, setDevices] = useState([]);
    const [selectedDevice, setSelectedDevice] = useState(null);
    const [sensorPoints, setSensorPoints] = useState([]);

    useEffect(() => {
        async function fetchDevices() {
            try {
                const resp = await axios.get(`${API_URL}/api/devices`);
                setDevices(resp.data);
            } catch (err) {
                console.error(err);
            }
        }
        fetchDevices();
    }, []);

    // If a device is selected, subscribe to live updates:
    useEffect(() => {
        if (!selectedDevice) return;
        const socket = io(API_URL, { transports: ['websocket'] });
        socket.on('sensorData', (data) => {
            if (data.deviceId === selectedDevice) {
                setSensorPoints(prev => [...prev, data]);
            }
        });
        return () => socket.disconnect();
    }, [selectedDevice]);

    if (!selectedDevice) {
        // Show list of devices
        return (
            <View style={{ padding: 20 }}>
                <Text style={{ fontSize: 24 }}>Devices</Text>
                <FlatList
                    data={devices}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <TouchableOpacity onPress={() => setSelectedDevice(item.id)}>
                            <Text style={{ fontSize: 18, marginVertical: 5 }}>{item.name}</Text>
                        </TouchableOpacity>
                    )}
                />
            </View>
        );
    }

    // If a device is selected, show its last readings
    return (
        <View style={{ padding: 20 }}>
            <TouchableOpacity onPress={() => setSelectedDevice(null)}>
                <Text style={{ color: 'blue' }}>← Back</Text>
            </TouchableOpacity>
            <Text style={{ fontSize: 24, marginTop: 10 }}>Device: {selectedDevice}</Text>
            <FlatList
                data={sensorPoints}
                keyExtractor={(_, idx) => idx.toString()}
                renderItem={({ item }) => (
                    <Text>
                        {new Date(item.timestamp).toLocaleTimeString()} — {item.value}°C
                    </Text>
                )}
            />
        </View>
    );
}
