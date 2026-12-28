// inscripciones_publicas.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const InscripcionPublica = sequelize.define('inscripciones_publicas', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    torneo_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    codigo: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true
    },
    activa: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    fecha_limite: {
        type: DataTypes.DATEONLY,
        allowNull: true
    }
}, {
    timestamps: true,
    createdAt: 'createdAt',
    updatedAt: false,
    tableName: 'inscripciones_publicas'
});

module.exports = InscripcionPublica;