const { Sequelize } = require('sequelize');
const path = require('path');

// Use the DATABASE_URL from .env or default to a local file
const dbPath = process.env.DATABASE_URL || './database.sqlite';

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.resolve(__dirname, '..', dbPath),
    logging: false, // set to console.log if you want SQL logs
});

module.exports = sequelize;