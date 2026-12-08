const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Acta = sequelize.define('actas', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    partido_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true
    },
    arbitro_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    observaciones: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    cerrada: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    }
}, {
    timestamps: true,
    createdAt: 'createdAt',
    updatedAt: false,
    tableName: 'actas'
});

module.exports = Acta;