// backend/models/BatteryStatus.js
const { DataTypes, Model } = require('sequelize');

class BatteryStatus extends Model {
    static initModel(sequelize) {
        BatteryStatus.init({
            id: {
                type: DataTypes.INTEGER,
                autoIncrement: true,
                primaryKey: true
            },
            deviceId: {
                type: DataTypes.UUID,
                allowNull: false
            },
            timestamp: {
                type: DataTypes.DATE,
                allowNull: false,
                defaultValue: DataTypes.NOW
            },
            level: {
                type: DataTypes.INTEGER, // percentage 0–100
                allowNull: false
            },
            healthStatus: {
                type: DataTypes.STRING, // e.g., “OK”, “LOW”, “CRITICAL”
                allowNull: false
            }
        }, {
            sequelize,
            modelName: 'BatteryStatus',
            tableName: 'battery_status',
            timestamps: false
        });
    }
}

module.exports = BatteryStatus;