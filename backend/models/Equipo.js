const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Equipo = sequelize.define('equipos', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    torneo_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    nombre: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    delegado: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    telefono: {
        type: DataTypes.STRING(20),
        allowNull: true
    },
    // email: {
    //     type: DataTypes.STRING(150),
    //     allowNull: true,
    //     validate: { isEmail: true }
    // },
    capitan: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    color_principal: {
        type: DataTypes.STRING(20),
        allowNull: true
    },
    color_secundario: {
        type: DataTypes.STRING(20),
        allowNull: true
    },
    logo: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    estado: {
        type: DataTypes.STRING(20),
        defaultValue: 'activo'
    },
    estado_inscripcion: {
        type: DataTypes.STRING(20),
        defaultValue: 'pendiente'
        // 'pendiente', 'aprobado', 'rechazado'
    },
    observaciones: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    timestamps: true,
    createdAt: 'createdAt',
    updatedAt: false,
    tableName: 'equipos'
});

module.exports = Equipo;