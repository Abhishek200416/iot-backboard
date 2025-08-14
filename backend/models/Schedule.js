// backend/models/Schedule.js
const { DataTypes, Model } = require('sequelize');

class Schedule extends Model {
    static initModel(sequelize) {
        Schedule.init({
            id: {
                type: DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4,
                primaryKey: true,
            },
            deviceId: {
                type: DataTypes.UUID,
                allowNull: false,
            },
            cron: {
                // e.g. "30 18 * * *" or "5 * * * *"
                type: DataTypes.STRING,
                allowNull: false,
            },
            level: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            isActive: {
                type: DataTypes.BOOLEAN,
                defaultValue: true,
            },
        }, {
            sequelize,
            modelName: 'Schedule',
            tableName: 'schedules',
            timestamps: true,
        });
    }
}

module.exports = Schedule;