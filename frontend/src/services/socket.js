// frontend/services/socket.js
import { io } from 'socket.io-client';

const SERVER_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const socket = io(SERVER_URL, {
    transports: ['websocket'],
});

socket.on('connect', () => {
    console.log('🟢 Connected to WebSocket server:', socket.id);
});
socket.on('disconnect', () => {
    console.log('🔴 Disconnected from WebSocket server');
});
socket.on('connect_error', (err) => {
    console.error('❌ Socket.io connection error:', err.message);
});

export default socket;
