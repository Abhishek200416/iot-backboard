// backend/models/index.js
const sequelize = require('../config/database');
const Device = require('./Device');
const SensorData = require('./SensorData');
const BatteryStatus = require('./BatteryStatus');
const Schedule = require('./Schedule');
// const User         = require('./User'); // if you have a User model

// 1) Initialize each model by passing the Sequelize instance
Device.initModel(sequelize);
SensorData.initModel(sequelize);
BatteryStatus.initModel(sequelize);
Schedule.initModel(sequelize);
// User.initModel(sequelize);

// 2) Set up associations
Device.hasMany(SensorData, { foreignKey: 'deviceId' });
SensorData.belongsTo(Device, { foreignKey: 'deviceId' });

Device.hasMany(BatteryStatus, { foreignKey: 'deviceId' });
BatteryStatus.belongsTo(Device, { foreignKey: 'deviceId' });

// 🔑 Associate Schedule with Device as well:
Device.hasMany(Schedule, { foreignKey: 'deviceId' });
Schedule.belongsTo(Device, { foreignKey: 'deviceId' });

// 3) Export everything so controllers can use them
module.exports = {
    sequelize,
    Device,
    SensorData,
    BatteryStatus,
    Schedule,
    // User
};