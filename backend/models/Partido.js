const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Partido = sequelize.define('partidos', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    torneo_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    equipo_local: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    equipo_visitante: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    fecha: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    hora: {
        type: DataTypes.TIME,
        allowNull: true
    },
    jornada: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    semana: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    fase: {
        type: DataTypes.STRING(50),
        defaultValue: 'Regular'
    },
    arbitro_id: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    estado: {
        type: DataTypes.STRING(20),
        defaultValue: 'programado'
        // 'programado', 'en_curso', 'finalizado', 'cancelado', 'suspendido'
    },
    goles_local: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    goles_visitante: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    acta_cerrada: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    cancha: {
        type: DataTypes.STRING(50),
        defaultValue: 'Principal'
    }
}, {
    timestamps: true,
    createdAt: 'createdAt',
    updatedAt: false,
    tableName: 'partidos'
});

module.exports = Partido;