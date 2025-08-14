// backend/app.js
require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const bodyParser = require('body-parser');
const scheduleRoutes = require('./routes/schedule');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const { sequelize } = require('./models');
const { startMqtt } = require('./services/mqttService');
const { startCronJobs } = require('./cronWorker');

const server = http.createServer(app);
const { initSocket, getIo } = require('./services/socketService');
initSocket(server);
global.io = getIo();

sequelize
    .sync({ alter: true })
    .then(async() => {
        console.log('✅ Database & tables synchronized');
        startMqtt();
        await startCronJobs();
        console.log('✅ Cron jobs started');
    })
    .catch((err) => {
        console.error('❌ Error syncing DB:', err);
        process.exit(1);
    });

app.use('/api/devices', require('./routes/devices'));
app.use('/api/data', require('./routes/data'));
app.use('/api/control', require('./routes/control'));
app.use('/api/schedules', scheduleRoutes);

app.get('/', (req, res) => {
    res.json({ message: 'IoT Backboard API is running' });
});

const { errorHandler } = require('./middleware/errorHandler');
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`🚀 Server listening on http://localhost:${PORT}`);
});