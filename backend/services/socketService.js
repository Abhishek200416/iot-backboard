// backend/services/socketService.js

let ioInstance;

function initSocket(server) {
    // Server is your HTTP server (from http.createServer(app))
    const { Server } = require('socket.io');
    ioInstance = new Server(server, {
        cors: {
            origin: 'http://localhost:3000',
            methods: ['GET', 'POST']
        }
    });
    ioInstance.on('connection', (socket) => {
        console.log('🟢 WebSocket connected:', socket.id);
        socket.on('disconnect', () => {
            console.log('🔴 WebSocket disconnected:', socket.id);
        });
    });
}

function getIo() {
    if (!ioInstance) throw new Error('Socket.io not initialized');
    return ioInstance;
}

module.exports = { initSocket, getIo };