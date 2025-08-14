import React, { useEffect, useState, useRef } from 'react';
import {
    getSensorData,
    getBatteryData,
    controlBattery,
    createSchedule,
    listSchedules,
    updateSchedule,
    deleteSchedule,
} from '../services/api';
import socket from '../services/socket';
import Graph from './Graph';
import InteractiveGraph from './InteractiveGraph';
import '../styles/Dashboard.css';

// A simple “Edit Schedule” modal. When open, it shows fields to adjust time/frequency/level.
function EditScheduleModal({ visible, schedule, onSave, onCancel }) {
    const [editTime, setEditTime] = useState('');
    const [editLevel, setEditLevel] = useState('');
    const [editFreq, setEditFreq] = useState('');

    // Whenever `schedule` changes, prefill the form fields
    useEffect(() => {
        if (schedule) {
            // schedule.cron → derive a “YYYY-MM-DDTHH:mm” string so that the datetime-local input can display it
            const [minute, hour, day, month] = schedule.cron.split(' ');
            // Note: Cron format is “m h D M *”. We assume single-day “once” schedules were created like “30 18 2 6 *”
            // We’ll reconstruct a local Date object for just “once” schedules; for recurring (hourly/daily), leave blank
            if (schedule.cron.includes('* * *')) {
                // “hourly” or “daily” could be represented differently; skip prefill
                setEditTime('');
                setEditFreq('');
            } else {
                // For “once” style: minute hour day month *
                const year = new Date().getFullYear(); // assume current year, since cron only stored D and M
                const isoString = new Date(year, parseInt(month, 10) - 1, parseInt(day, 10), parseInt(hour, 10), parseInt(minute, 10))
                    .toISOString()
                    .slice(0, 16);
                setEditTime(isoString);
                setEditFreq('once');
            }
            setEditLevel(schedule.level.toString());
        }
    }, [schedule]);

    if (!visible || !schedule) return null;

    const handleSave = () => {
        const lvl = parseInt(editLevel, 10);
        if (isNaN(lvl) || lvl < 0 || lvl > 100) {
            alert('Please enter a valid battery level (0–100).');
            return;
        }
        const newCron = buildCronExpression(editTime, editFreq);
        onSave({ id: schedule.id, cron: newCron, level: lvl });
    };

    // Helper mirrors the one in DeviceDetail
    function buildCronExpression(dateTimeISO, freq) {
        if (!dateTimeISO) return schedule.cron; // if the user didn’t change time
        const dt = new Date(dateTimeISO);
        const m = dt.getMinutes();
        const h = dt.getHours();
        const D = dt.getDate();
        const Mo = dt.getMonth() + 1;
        if (freq === 'once') {
            return `${m} ${h} ${D} ${Mo} *`;
        } else if (freq === 'hourly') {
            return `${m} * * * *`;
        } else if (freq === 'daily') {
            return `${m} ${h} * * *`;
        } else {
            return schedule.cron;
        }
    }

    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <h3 className="modal-header">Edit Schedule</h3>
                <div className="modal-body">
                    <div className="form-group">
                        <label>New Time</label>
                        <input
                            type="datetime-local"
                            value={editTime}
                            onChange={e => setEditTime(e.target.value)}
                            className="form-control"
                        />
                    </div>
                    <div className="form-group">
                        <label>Frequency</label>
                        <select
                            value={editFreq}
                            onChange={e => setEditFreq(e.target.value)}
                            className="form-control"
                        >
                            <option value="">-- Keep existing --</option>
                            <option value="once">Once</option>
                            <option value="hourly">Hourly</option>
                            <option value="daily">Daily</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Battery Level (%)</label>
                        <input
                            type="number"
                            min="0"
                            max="100"
                            value={editLevel}
                            onChange={e => setEditLevel(e.target.value)}
                            className="form-control"
                        />
                    </div>
                </div>
                <div className="modal-footer">
                    <button onClick={handleSave} className="btn btn-primary">
                        Save Changes
                    </button>
                    <button onClick={onCancel} className="btn btn-secondary">
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function DeviceDetail({ deviceId, authToken, goBack }) {
    // ─────────────────────────────────────────────────────────────────────────────
    // 1) Sensor state
    const [sensorPoints, setSensorPoints] = useState([]);

    // 2) Battery state
    const [batteryPoints, setBatteryPoints] = useState([]);
    const [liveBatteryPoints, setLiveBatteryPoints] = useState([]);
    const [latestBatteryLevel, setLatestBatteryLevel] = useState(0);
    const [batteryError, setBatteryError] = useState(null);
    const [batteryTab, setBatteryTab] = useState('history');

    // 3) Control-mode toggle
    const [useGraphControl, setUseGraphControl] = useState(true);
    const [manualLevel, setManualLevel] = useState('');

    // 4) History-interval dropdown
    const [historyInterval, setHistoryInterval] = useState('100');

    // 5) Scheduling form state
    const [scheduleTime, setScheduleTime] = useState('');
    const [scheduleLevel, setScheduleLevel] = useState('');
    const [scheduleFreq, setScheduleFreq] = useState('');

    // 6) “Saved schedules” list
    const [schedules, setSchedules] = useState([]);

    // 7) Modal / “editing” state
    const [editingSchedule, setEditingSchedule] = useState(null);
    const [showEditModal, setShowEditModal] = useState(false);

    const clickInProgress = useRef(false);

    // ─────────────────────────────────────────────────────────────────────────────
    // A) Fetch initial data & subscribe to MQTT
    useEffect(() => {
        async function fetchInitialData() {
            try {
                // (1) Sensor history (limit 100)
                const sensorResp = await getSensorData(deviceId, 100);
                setSensorPoints(
                    sensorResp.data.map(row => ({
                        timestamp: row.timestamp,
                        value: row.value,
                    }))
                );

                // (2) Battery history (limit = historyInterval)
                const battResp = await getBatteryData(deviceId, parseInt(historyInterval, 10));
                const mappedBatt = battResp.data.map(row => ({
                    timestamp: row.timestamp,
                    level: row.level,
                }));
                setBatteryPoints(mappedBatt);

                // (3) Last 20 for live chart
                const last20 = mappedBatt.slice(-20);
                setLiveBatteryPoints(last20.map(pt => ({ timestamp: pt.timestamp, value: pt.level })));

                // (4) Current battery level & low-battery check
                if (mappedBatt.length > 0) {
                    const lastLevel = mappedBatt[mappedBatt.length - 1].level;
                    setLatestBatteryLevel(lastLevel);
                    setBatteryError(lastLevel < 10 ? { msg: 'Battery critically low', level: lastLevel } : null);
                } else {
                    setLatestBatteryLevel(0);
                }
            } catch (err) {
                console.error('Error fetching initial data:', err);
            }
        }
        fetchInitialData();

        // (5) Socket listeners
        function onSensorData(data) {
            if (data.deviceId === deviceId) {
                setSensorPoints(prev => [...prev, { timestamp: data.timestamp, value: data.value }]);
            }
        }
        function onBatteryStatus(data) {
            if (data.deviceId === deviceId) {
                // Append to full history
                setBatteryPoints(prev => [...prev, { timestamp: data.timestamp, level: data.level }]);
                // Append to live (keep only last 20)
                setLiveBatteryPoints(prev => {
                    const next = [...prev, { timestamp: data.timestamp, value: data.level }];
                    return next.slice(-20);
                });
                setBatteryError(data.level < 10 ? { msg: 'Battery critically low', level: data.level } : null);

                if (!clickInProgress.current) {
                    setLatestBatteryLevel(data.level);
                }
                clickInProgress.current = false;
            }
        }

        socket.on('sensorData', onSensorData);
        socket.on('batteryStatus', onBatteryStatus);
        return () => {
            socket.off('sensorData', onSensorData);
            socket.off('batteryStatus', onBatteryStatus);
        };
    }, [deviceId, historyInterval]);

    // ─────────────────────────────────────────────────────────────────────────────
    // B) SET_LEVEL via Graph Click
    const handleBatteryClick = async clickedPercent => {
        clickInProgress.current = true;
        try {
            await controlBattery(deviceId, 'SET_LEVEL', clickedPercent);
            setLatestBatteryLevel(clickedPercent);
            console.log(`✅ Sent SET_LEVEL = ${clickedPercent}%`);
        } catch (err) {
            console.error('❌ Failed to send SET_LEVEL:', err);
        }
    };

    // ─────────────────────────────────────────────────────────────────────────────
    // C) SET_LEVEL via numeric input + “Send” button
    const handleNumericSend = async () => {
        const pct = parseInt(manualLevel, 10);
        if (isNaN(pct) || pct < 0 || pct > 100) {
            alert('Please enter a valid percentage (0–100).');
            return;
        }
        clickInProgress.current = true;
        try {
            await controlBattery(deviceId, 'SET_LEVEL', pct);
            setLatestBatteryLevel(pct);
            setManualLevel('');
            console.log(`✅ Sent SET_LEVEL = ${pct}% (via input)`);
        } catch (err) {
            console.error('❌ Failed to send SET_LEVEL (input):', err);
        }
    };

    // ─────────────────────────────────────────────────────────────────────────────
    // D) Fetch all saved schedules for this device
    const refreshSchedules = async () => {
        try {
            const resp = await listSchedules(deviceId);
            console.log('>>> fetched schedules:', resp.data);
            setSchedules(resp.data);
        } catch (err) {
            console.error('❌ Failed to fetch schedules:', err);
        }
    };

    // Load schedules when component mounts or when deviceId changes
    useEffect(() => {
        if (deviceId) {
            refreshSchedules();
        }
    }, [deviceId]);

    // ─────────────────────────────────────────────────────────────────────────────
    // E) Create a new schedule
    const handleCreateSchedule = async e => {
        e.preventDefault();
        if (!scheduleTime || scheduleLevel === '') {
            alert('Please pick a time and a battery level.');
            return;
        }
        const levelNum = parseInt(scheduleLevel, 10);
        if (isNaN(levelNum) || levelNum < 0 || levelNum > 100) {
            alert('Scheduled level must be between 0 and 100.');
            return;
        }

        try {
            const payload = {
                deviceId,
                level: levelNum,
                cron: buildCronExpression(scheduleTime, scheduleFreq),
            };
            await createSchedule(payload);
            alert('✅ Schedule created successfully.');
            setScheduleTime('');
            setScheduleLevel('');
            setScheduleFreq('');
            refreshSchedules();
        } catch (err) {
            console.error('❌ Failed to create schedule:', err);
            alert('Error creating schedule.');
        }
    };

    // Helper: convert “YYYY-MM-DDTHH:mm” + freq → cron string
    function buildCronExpression(dateTimeISO, freq) {
        const dt = new Date(dateTimeISO);
        const m = dt.getMinutes();
        const h = dt.getHours();
        const D = dt.getDate();
        const Mo = dt.getMonth() + 1;
        if (freq === 'once') {
            return `${m} ${h} ${D} ${Mo} *`;
        } else if (freq === 'hourly') {
            return `${m} * * * *`;
        } else if (freq === 'daily') {
            return `${m} ${h} * * *`;
        } else {
            return `${m} ${h} ${D} ${Mo} *`;
        }
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // F) Handle “Disable/Enable” toggle
    const handleToggleActive = async sched => {
        try {
            await updateSchedule(sched.id, { isActive: !sched.isActive });
            refreshSchedules();
        } catch (err) {
            console.error('❌ Failed to toggle active status:', err);
            alert('Error toggling schedule.');
        }
    };

    // ─────────────────────────────────────────────────────────────────────────────
    // G) Handle “Delete” schedule
    const handleDeleteSchedule = async id => {
        if (!window.confirm('Really delete this schedule?')) return;
        try {
            await deleteSchedule(id);
            refreshSchedules();
        } catch (err) {
            console.error('❌ Failed to delete schedule:', err);
            alert('Error deleting schedule.');
        }
    };

    // ─────────────────────────────────────────────────────────────────────────────
    // H) Handle “Edit” schedule (open the modal)
    const handleEditClick = sched => {
        setEditingSchedule(sched);
        setShowEditModal(true);
    };

    // I) Save changes from the modal
    const handleSaveEdit = async ({ id, cron, level }) => {
        try {
            await updateSchedule(id, { cron, level });
            setShowEditModal(false);
            setEditingSchedule(null);
            refreshSchedules();
        } catch (err) {
            console.error('❌ Failed to save edited schedule:', err);
            alert('Error saving changes.');
        }
    };

    // J) Close the edit modal without saving
    const handleCancelEdit = () => {
        setShowEditModal(false);
        setEditingSchedule(null);
    };

    // ─────────────────────────────────────────────────────────────────────────────
    return (
        <div className="device-detail">
            <button onClick={goBack} className="btn btn-link device-detail__back">
                ← Back to Device List
            </button>

            {/* DEVICE_ID & AUTH_TOKEN */}
            <div className="device-detail__codes">
                <p className="device-detail__code-label">
                    <strong>DEVICE_ID:</strong>{' '}
                    <code className="device-detail__code-value">{deviceId}</code>
                </p>
                <p className="device-detail__code-label">
                    <strong>AUTH_TOKEN:</strong>{' '}
                    <code className="device-detail__code-value">{authToken || '—'}</code>
                </p>
            </div>

            <h2 className="device-detail__title">Device: {deviceId}</h2>

            {/* 1) Live Sensor Chart */}
            <section className="data-section">
                <h3 className="data-section__header">Live Sensor Data</h3>
                {sensorPoints.length === 0 ? (
                    <p className="data-section__empty">No sensor data yet.</p>
                ) : (
                    <div className="graph-container">
                        <Graph dataPoints={sensorPoints} label="Temperature (°C)" color="rgba(255,99,132,1)" />
                    </div>
                )}
            </section>

            {/* 2) Combined Battery Panel (History + Live) */}
            <section className="data-section battery-panel">
                <div className="battery-panel__header">
                    <h3 className="data-section__header">Battery</h3>
                    <div className="battery-panel__tabs">
                        <button
                            className={`battery-panel__tab ${batteryTab === 'history' ? 'battery-panel__tab--active' : ''}`}
                            onClick={() => setBatteryTab('history')}
                        >
                            History
                        </button>
                        <button
                            className={`battery-panel__tab ${batteryTab === 'live' ? 'battery-panel__tab--active' : ''}`}
                            onClick={() => setBatteryTab('live')}
                        >
                            Live Control
                        </button>
                    </div>
                </div>

                {batteryError && (
                    <div className="battery-panel__error">
                        ⚠️ {batteryError.msg} (Level: {batteryError.level}%)
                    </div>
                )}

                {batteryTab === 'history' ? (
                    // ────────────────────────────────────────────────────────────────────────────────────
                    // 2A) BATTERY HISTORY (READ-ONLY)
                    // ────────────────────────────────────────────────────────────────────────────────────
                    <>
                        <div className="history-interval">
                            <label>
                                Show last&nbsp;
                                <select
                                    value={historyInterval}
                                    onChange={e => setHistoryInterval(e.target.value)}
                                    className="form-control-sm"
                                >
                                    <option value="20">20 points</option>
                                    <option value="50">50 points</option>
                                    <option value="100">100 points</option>
                                    <option value="200">200 points</option>
                                </select>
                                &nbsp;of data
                            </label>
                        </div>

                        {batteryPoints.length === 0 ? (
                            <>
                                <p className="data-section__empty">No battery history yet.</p>
                                <p className="battery-panel__note">Device not connected—unable to display history.</p>
                            </>
                        ) : (
                            <div className="graph-container">
                                <Graph
                                    dataPoints={batteryPoints.map(pt => ({ timestamp: pt.timestamp, value: pt.level }))}
                                    label="Battery Level (%)"
                                    color="rgba(54,162,235,1)"
                                />
                            </div>
                        )}
                        {batteryPoints.length > 0 && (
                            <p className="battery-panel__note">
                                This chart shows up to the last {historyInterval} data points.
                            </p>
                        )}
                    </>
                ) : (
                    // ────────────────────────────────────────────────────────────────────────────────────
                    // 2B) LIVE BATTERY CONTROL (INTERACTIVE)
                    // ────────────────────────────────────────────────────────────────────────────────────
                    <>
                        <div className="control-mode-toggle">
                            <label>
                                <input
                                    type="radio"
                                    name="controlMode"
                                    checked={useGraphControl}
                                    onChange={() => setUseGraphControl(true)}
                                />
                                <span>Use Graph</span>
                            </label>
                            <label>
                                <input
                                    type="radio"
                                    name="controlMode"
                                    checked={!useGraphControl}
                                    onChange={() => setUseGraphControl(false)}
                                />
                                <span>Use Numeric Input</span>
                            </label>
                        </div>

                        {useGraphControl ? (
                            <div className="graph-container">
                                <InteractiveGraph
                                    dataPoints={liveBatteryPoints.length > 0 ? liveBatteryPoints : [{ timestamp: Date.now(), value: 0 }]}
                                    label="Battery Level (%)"
                                    color="rgba(54,162,235,1)"
                                    readOnly={false}
                                    onClickLevel={handleBatteryClick}
                                    currentLevel={latestBatteryLevel}
                                />
                            </div>
                        ) : (
                            <div className="numeric-control">
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    placeholder="Enter 0–100%"
                                    value={manualLevel}
                                    onChange={e => setManualLevel(e.target.value)}
                                    className="form-control-inline"
                                />
                                <button onClick={handleNumericSend} className="btn btn-secondary">
                                    Send
                                </button>
                                <span className="current-level">Current Level: <strong>{latestBatteryLevel}%</strong></span>
                            </div>
                        )}

                        <div className="device-detail__controls">
                            <button
                                onClick={() => {
                                    clickInProgress.current = true;
                                    controlBattery(deviceId, 'SET_LEVEL', 1).then(() => setLatestBatteryLevel(1));
                                }}
                                className="btn btn-primary device-detail__button"
                            >
                                Turn Battery ON (→ 1%)
                            </button>
                            <button
                                onClick={() => {
                                    clickInProgress.current = true;
                                    controlBattery(deviceId, 'SET_LEVEL', 0).then(() => setLatestBatteryLevel(0));
                                }}
                                className="btn btn-danger device-detail__button"
                            >
                                Turn Battery OFF (→ 0%)
                            </button>
                        </div>
                    </>
                )}

                {/* ─────────────────────────────────────────────────────────────────────────────
           3) SCHEDULING FORM
        ───────────────────────────────────────────────────────────────────────────── */}
                <div className="scheduling-section">
                    <h3 className="data-section__header">Schedule a Future SET_LEVEL</h3>
                    <form onSubmit={handleCreateSchedule} className="schedule-form">
                        <div className="form-group-inline">
                            <label>Time (⏰)</label>
                            <input
                                type="datetime-local"
                                value={scheduleTime}
                                onChange={e => setScheduleTime(e.target.value)}
                                className="form-control"
                            />
                        </div>

                        <div className="form-group-inline">
                            <label>Level (%) 🎛️</label>
                            <input
                                type="number"
                                min="0"
                                max="100"
                                placeholder="0–100"
                                value={scheduleLevel}
                                onChange={e => setScheduleLevel(e.target.value)}
                                className="form-control"
                            />
                        </div>

                        <div className="form-group-inline">
                            <label>Frequency 🔄</label>
                            <select
                                value={scheduleFreq}
                                onChange={e => setScheduleFreq(e.target.value)}
                                className="form-control"
                            >
                                <option value="">Once</option>
                                <option value="once">Once</option>
                                <option value="hourly">Hourly</option>
                                <option value="daily">Daily</option>
                            </select>
                        </div>

                        <button type="submit" className="btn btn-secondary">
                            Save Schedule
                        </button>
                    </form>
                    <p className="schedule-help-text">
                        You can schedule a future SET_LEVEL (e.g. at 18:30 on 2025-06-02), or make it recur hourly/daily.
                    </p>

                    {/* ─────────────────────────────────────────────────────────────────────────
             4) DISPLAY “Saved Schedules” IN A TABLE BELOW
          ───────────────────────────────────────────────────────────────────────── */}
                    <div className="saved-schedules">
                        <h4>Saved Schedules</h4>
                        {schedules.length === 0 ? (
                            <p className="no-schedules-text">No schedules yet.</p>
                        ) : (
                            <table className="schedule-table">
                                <thead>
                                    <tr>
                                        <th>Cron Expression</th>
                                        <th>Level (%)</th>
                                        <th>Active</th>
                                        <th>Created At</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {schedules.map(sched => (
                                        <tr key={sched.id}>
                                            <td className="schedule-cron">{sched.cron}</td>
                                            <td>{sched.level}%</td>
                                            <td>
                                                {sched.isActive ? (
                                                    <span className="status-pill status-pill--online">Yes</span>
                                                ) : (
                                                    <span className="status-pill status-pill--offline">No</span>
                                                )}
                                            </td>
                                            <td className="created-at">
                                                {new Date(sched.createdAt).toLocaleString()}
                                            </td>
                                            <td className="schedule-actions">
                                                <button
                                                    onClick={() => handleToggleActive(sched)}
                                                    className={`btn btn-link btn-enable ${sched.isActive ? '' : 'disabled'}`}
                                                >
                                                    {sched.isActive ? 'Disable' : 'Enable'}
                                                </button>
                                                <button
                                                    onClick={() => handleEditClick(sched)}
                                                    className="btn btn-link btn-edit"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteSchedule(sched.id)}
                                                    className="btn btn-danger btn-delete"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            </section>

            {/* 5) Edit Schedule Modal */}
            <EditScheduleModal
                visible={showEditModal}
                schedule={editingSchedule}
                onSave={handleSaveEdit}
                onCancel={handleCancelEdit}
            />
        </div>
    );
}
