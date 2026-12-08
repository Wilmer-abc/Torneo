const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Gol = sequelize.define('goles', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    partido_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    jugador_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    equipo_id: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    minuto: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
}, {
    timestamps: true,
    createdAt: 'createdAt',
    updatedAt: false,
    tableName: 'goles'
});

module.exports = Gol;