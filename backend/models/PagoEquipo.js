// models/PagoEquipo.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PagoEquipo = sequelize.define('pagos_equipos', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  equipo_id: { type: DataTypes.INTEGER, allowNull: false },
  torneo_id: { type: DataTypes.INTEGER, allowNull: false },
  monto: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  fecha: { type: DataTypes.DATEONLY, allowNull: false },
  estado: { type: DataTypes.STRING(20), defaultValue: 'confirmado' },
  metodo_pago: { type: DataTypes.STRING(30), defaultValue: 'efectivo' },
  referencia: { type: DataTypes.STRING(100), allowNull: true }
}, {
  timestamps: true,
  createdAt: 'createdAt',
  updatedAt: false,
  tableName: 'pagos_equipos'
});

module.exports = PagoEquipo;