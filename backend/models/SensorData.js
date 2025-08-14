// backend/models/SensorData.js
const { DataTypes, Model } = require('sequelize');

class SensorData extends Model {
    static initModel(sequelize) {
        SensorData.init({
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
            readingType: {
                type: DataTypes.STRING, // e.g., "temperature", "humidity"
                allowNull: false
            },
            value: {
                type: DataTypes.FLOAT,
                allowNull: false
            }
        }, {
            sequelize,
            modelName: 'SensorData',
            tableName: 'sensor_data',
            timestamps: false
        });
    }
}

module.exports = SensorData;