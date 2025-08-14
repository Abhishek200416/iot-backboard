// src/components/DeviceList.js
import React, { useEffect, useState } from 'react';
import { listDevices, deleteDevice } from '../services/api';
import '../styles/Dashboard.css';

export default function DeviceList({ onSelectDevice }) {
    const [devices, setDevices] = useState([]);
    const [loading, setLoading] = useState(false);

    // Helper to load the list
    const fetchDevices = async () => {
        setLoading(true);
        try {
            const resp = await listDevices();
            setDevices(resp.data);
        } catch (err) {
            console.error('Failed to fetch devices', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDevices();
    }, []);

    // Delete handler
    const handleDelete = async (deviceId) => {
        if (!window.confirm('Are you sure you want to delete this device?')) {
            return;
        }
        try {
            await deleteDevice(deviceId);
            // Re-fetch updated list
            fetchDevices();
        } catch (err) {
            console.error('Failed to delete device', err);
        }
    };

    return (
        <div className="device-list">
            <h2 className="device-list__title">Registered Devices</h2>
            {loading ? (
                <p>Loading...</p>
            ) : (
                <table className="device-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Name</th>
                            <th>Status</th>
                            <th>Created At</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {devices.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="device-table__empty">
                                    No devices registered yet.
                                </td>
                            </tr>
                        ) : (
                            devices.map((device) => (
                                <tr key={device.id}>
                                    <td className="device-table__cell--id">{device.id}</td>
                                    <td>{device.name}</td>
                                    <td>
                                        <span
                                            className={`status-pill status-pill--${device.status === 'online' ? 'online' : 'offline'
                                                }`}
                                        >
                                            {device.status}
                                        </span>
                                    </td>
                                    <td>{new Date(device.createdAt).toLocaleString()}</td>
                                    <td>
                                        <button
                                            onClick={() => onSelectDevice(device.id)}
                                            className="btn btn-secondary device-table__button"
                                        >
                                            View
                                        </button>
                                        <button
                                            onClick={() => handleDelete(device.id)}
                                            className="btn btn-danger device-table__button"
                                            style={{ marginLeft: '0.5rem' }}
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            )}
        </div>
    );
}
