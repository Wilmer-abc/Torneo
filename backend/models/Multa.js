// models/Multa.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Multa = sequelize.define('multas', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  jugador_id: { type: DataTypes.INTEGER, allowNull: false },
  partido_id: { type: DataTypes.INTEGER, allowNull: false },
  tipo: { type: DataTypes.STRING(20), allowNull: false },       // 'amarilla' | 'roja'
  monto: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  estado: { type: DataTypes.STRING(20), defaultValue: 'pendiente' }, // pendiente | pagada | cancelada
  fecha_pago: { type: DataTypes.DATE, allowNull: true },
  fecha_cancelacion: { type: DataTypes.DATE, allowNull: true },
  motivo_cancelacion: { type: DataTypes.STRING(255), allowNull: true }
}, {
  timestamps: false,
  tableName: 'multas'
});

module.exports = Multa;