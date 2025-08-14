// src/components/DeviceForm.js
import React, { useState } from 'react';
import { registerDevice } from '../services/api';
import '../styles/Dashboard.css';

export default function DeviceForm({ onRegistered }) {
    const [name, setName] = useState('');
    const [result, setResult] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const resp = await registerDevice(name.trim());
            setResult(resp.data);
            // pass both values up:
            onRegistered({ deviceId: resp.data.deviceId, authToken: resp.data.authToken });
        } catch (err) {
            console.error('Failed to register device', err);
        }
    };

    return (
        <div className="device-form">
            {!result ? (
                <>
                    <h3 className="device-form__title">Add New Device</h3>
                    <form onSubmit={handleSubmit} className="device-form__form">
                        <label className="device-form__label">
                            Device Name:
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                className="device-form__input"
                                placeholder="Enter a friendly name"
                            />
                        </label>
                        <button
                            type="submit"
                            className="btn btn-primary device-form__button"
                        >
                            Register
                        </button>
                    </form>
                </>
            ) : (
                <div className="device-form__success-card">
                    <p className="device-form__success-title">
                        <strong>✔️ Device registered!</strong> Save these values in your
                        MCU config:
                    </p>
                    <div className="device-form__code-block">
                        <code>DEVICE_ID: {result.deviceId}</code>
                    </div>
                    <div className="device-form__code-block">
                        <code>AUTH_TOKEN: {result.authToken}</code>
                    </div>
                    <p className="device-form__note">
                        Now rebuild/flash your microcontroller with those macros in <code>mqtt_config.h</code>.
                    </p>
                </div>
            )}
        </div>
    );
}
