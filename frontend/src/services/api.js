// src/services/api.js
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export const registerDevice = (name) =>
    axios.post(`${API_URL}/api/devices/register`, { name });

export const listDevices = () =>
    axios.get(`${API_URL}/api/devices`);

export const getDeviceById = (deviceId) =>
    axios.get(`${API_URL}/api/devices/${deviceId}`);

export const deleteDevice = (deviceId) =>
    axios.delete(`${API_URL}/api/devices/${deviceId}`);

export const getSensorData = (deviceId, limit = 50) =>
    axios.get(`${API_URL}/api/data/sensor/${deviceId}?limit=${limit}`);

export const getBatteryData = (deviceId, limit = 50) =>
    axios.get(`${API_URL}/api/data/battery/${deviceId}?limit=${limit}`);

export const controlBattery = (deviceId, command, level) =>
    axios.post(`${API_URL}/api/control/battery`, { deviceId, command, level });

// ――― EXISTING SCHEDULE HELPERS ―――
// createSchedule: POST /api/schedules
export const createSchedule = (payload) =>
    axios.post(`${API_URL}/api/schedules`, payload);

// listSchedules: GET /api/schedules?deviceId=<id>
export const listSchedules = (deviceId) =>
    axios.get(`${API_URL}/api/schedules`, { params: { deviceId } });

// ――― NEW ―――
// updateSchedule: PATCH /api/schedules/:id
export const updateSchedule = (id, data) =>
    axios.patch(`${API_URL}/api/schedules/${id}`, data);

// deleteSchedule: DELETE /api/schedules/:id
export const deleteSchedule = (id) =>
    axios.delete(`${API_URL}/api/schedules/${id}`);