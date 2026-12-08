const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Jugador = sequelize.define('jugadores', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    equipo_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    nombre: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    numero: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    dorsal: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    posicion: {
        type: DataTypes.STRING(30),
        allowNull: true
    },
    es_capitan: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    fecha_nacimiento: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    activo: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
}, {
    timestamps: false,
    tableName: 'jugadores'
});

module.exports = Jugador;