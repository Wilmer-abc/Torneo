const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Tarjeta = sequelize.define('tarjetas', {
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
    tipo: {
        type: DataTypes.STRING(20),
        allowNull: false
        // 'amarilla' | 'roja'
    },
    minuto: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
}, {
    timestamps: true,
    createdAt: 'createdAt',
    updatedAt: false,
    tableName: 'tarjetas'
});

module.exports = Tarjeta;