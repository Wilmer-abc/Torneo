const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Torneo = sequelize.define('torneos', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    nombre: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    anio: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    fecha_inicio: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    fecha_fin: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    costo_inscripcion: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 0
    },
    multa_amarilla: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 0
    },
    multa_roja: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 0
    },
    estado: {
        type: DataTypes.STRING(20),
        defaultValue: 'inscripcion'
        // estados: 'inscripcion', 'en_curso', 'finalizado', 'cancelado'
    },
    adminId: {
        type: DataTypes.INTEGER,
        allowNull: true
    }
}, {
    timestamps: false,
    tableName: 'torneos'
});

module.exports = Torneo;