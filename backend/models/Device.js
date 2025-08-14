// backend/models/Device.js
const { DataTypes, Model } = require('sequelize');
const crypto = require('crypto');

class Device extends Model {
    static initModel(sequelize) {
        Device.init({
            id: {
                type: DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4, // auto‐generates a UUIDv4
                primaryKey: true
            },
            name: {
                type: DataTypes.STRING,
                allowNull: false
            },
            authToken: {
                type: DataTypes.STRING,
                allowNull: false,
                unique: true
            },
            status: {
                type: DataTypes.STRING,
                defaultValue: 'offline' // we’ll flip this to “online” when the MCU connects via MQTT
            }
        }, {
            sequelize,
            modelName: 'Device',
            tableName: 'devices',
            timestamps: true
        });
    }
}

module.exports = Device;