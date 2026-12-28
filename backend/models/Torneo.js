// models/Torneo.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Torneo = sequelize.define('torneos', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  nombre: { type: DataTypes.STRING, allowNull: false },
  anio: { type: DataTypes.INTEGER, allowNull: false },
  fecha_inicio: { type: DataTypes.DATEONLY, allowNull: true },
  fecha_fin: { type: DataTypes.DATEONLY, allowNull: true },
  costo_inscripcion: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  multa_amarilla: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  multa_roja: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  estado: { type: DataTypes.STRING, defaultValue: 'inscripcion' },
  adminId: { type: DataTypes.INTEGER, allowNull: true },
  // Branding
  logo_url: { type: DataTypes.STRING, allowNull: true },
  color_primario: { type: DataTypes.STRING(20), defaultValue: '#0d47a1' },
  color_secundario: { type: DataTypes.STRING(20), defaultValue: '#1976d2' },
  watermark_url: { type: DataTypes.STRING, allowNull: true },
  titulo_reporte: { type: DataTypes.STRING(150), allowNull: true },
  subtitulo_reporte: { type: DataTypes.STRING(150), allowNull: true }
}, {
  timestamps: false,
  tableName: 'torneos'
});

module.exports = Torneo;