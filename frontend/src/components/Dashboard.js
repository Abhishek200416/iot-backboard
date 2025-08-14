// src/components/Dashboard.js
import React, { useState, useCallback } from 'react';
import DeviceForm from './DeviceForm';
import DeviceList from './DeviceList';
import DeviceDetail from './DeviceDetail';
import '../styles/Dashboard.css';

export default function Dashboard() {
    // Which device is currently “viewed” (null = none)
    const [selectedDevice, setSelectedDevice] = useState(null);

    // Map each deviceId → authToken so we can show it later
    const [deviceTokens, setDeviceTokens] = useState({});

    // Bump this to force-refresh the DeviceList after a new registration
    const [refreshKey, setRefreshKey] = useState(0);

    // onRegistered now receives { deviceId, authToken }
    const handleRegistered = useCallback(({ deviceId, authToken }) => {
        // 1) Save authToken for that device
        setDeviceTokens((prev) => ({ ...prev, [deviceId]: authToken }));
        // 2) Force DeviceList to re-fetch
        setRefreshKey((k) => k + 1);
        // 3) Immediately open the detail for that device
        setSelectedDevice(deviceId);
    }, []);

    return (
        <div>
            {!selectedDevice && (
                <>
                    <DeviceForm onRegistered={handleRegistered} />
                    <hr />
                    <DeviceList
                        key={refreshKey}
                        onSelectDevice={(id) => setSelectedDevice(id)}
                    />
                </>
            )}

            {selectedDevice && (
                <DeviceDetail
                    deviceId={selectedDevice}
                    authToken={deviceTokens[selectedDevice] || ''}
                    goBack={() => setSelectedDevice(null)}
                />
            )}
        </div>
    );
}
