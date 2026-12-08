const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const HorarioDisponible = sequelize.define('horarios_disponibles', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    torneo_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    dia_semana: {
        type: DataTypes.STRING(20),
        allowNull: false
        // 'Lunes', 'Martes', ..., 'Domingo'
    },
    hora: {
        type: DataTypes.TIME,
        allowNull: false
    },
    cancha: {
        type: DataTypes.STRING(50),
        defaultValue: 'Principal'
    },
    activo: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
}, {
    timestamps: false,
    tableName: 'horarios_disponibles'
});

module.exports = HorarioDisponible;