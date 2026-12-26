// models/Posicion.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Posicion = sequelize.define('posiciones', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  torneo_id: { type: DataTypes.INTEGER, allowNull: false },
  equipo_id: { type: DataTypes.INTEGER, allowNull: false },
  pj: { type: DataTypes.INTEGER, defaultValue: 0 },
  pg: { type: DataTypes.INTEGER, defaultValue: 0 }, // G (triunfos)
  pe: { type: DataTypes.INTEGER, defaultValue: 0 }, // E
  pp: { type: DataTypes.INTEGER, defaultValue: 0 }, // P
  gf: { type: DataTypes.INTEGER, defaultValue: 0 }, // GF
  gc: { type: DataTypes.INTEGER, defaultValue: 0 }, // GC
  dg: { type: DataTypes.INTEGER, defaultValue: 0 }, // DG
  puntos: { type: DataTypes.INTEGER, defaultValue: 0 }
}, {
  timestamps: true,
  createdAt: false,
  updatedAt: 'updatedAt',
  tableName: 'posiciones'
});

module.exports = Posicion;