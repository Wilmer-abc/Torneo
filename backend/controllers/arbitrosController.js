// arbitrosController.js
const Usuario = require('../models/Usuario');
const Partido = require('../models/Partido');
const Equipo = require('../models/Equipo');
const Torneo = require('../models/Torneo');
const { Op } = require('sequelize');

// ============================================
// LISTAR ÁRBITROS DISPONIBLES
// ============================================
exports.listar = async (req, res) => {
  try {
    const { rol, id: adminId } = req.usuario;
    const where = { rol: 'ARBITRO', estado: 'activo' };
    if (rol === 'ADMIN') where.adminId = adminId;

    const arbitros = await Usuario.findAll({
      where,
      attributes: ['id', 'nombre', 'email', 'usuario'],
      order: [['nombre', 'ASC']]
    });
    res.json(arbitros);
  } catch (error) { /* ... */ }
};

// ============================================
// PARTIDOS ASIGNADOS AL ÁRBITRO LOGUEADO
// ============================================
exports.misPartidos = async (req, res) => {
    try {
        const arbitroId = req.usuario.id;

        const partidos = await Partido.findAll({
            where: { arbitro_id: arbitroId },
            order: [['fecha', 'ASC'], ['hora', 'ASC']],
            include: [
                { model: Equipo, as: 'local', attributes: ['id', 'nombre', 'logo'] },
                { model: Equipo, as: 'visitante', attributes: ['id', 'nombre', 'logo'] },
                { model: Torneo, as: 'torneo', attributes: ['id', 'nombre', 'anio', 'multa_amarilla', 'multa_roja'] }
            ]
        });

        res.json(partidos);
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error obteniendo partidos' });
    }
};

// ============================================
// DETALLE DE UN PARTIDO (para el acta)
// ============================================
exports.detallePartido = async (req, res) => {
    try {
        const { id } = req.params;
        const arbitroId = req.usuario.id;

        const partido = await Partido.findByPk(id, {
            include: [
                { model: Equipo, as: 'local', attributes: ['id', 'nombre', 'logo'] },
                { model: Equipo, as: 'visitante', attributes: ['id', 'nombre', 'logo'] },
                { model: Torneo, as: 'torneo', attributes: ['id', 'nombre', 'multa_amarilla', 'multa_roja'] }
            ]
        });

        if (!partido) {
            return res.status(404).json({ msg: 'Partido no encontrado' });
        }

        if (partido.arbitro_id !== arbitroId && req.usuario.rol !== 'ADMIN' && req.usuario.rol !== 'SUPER_ADMIN') {
            return res.status(403).json({ msg: 'No tienes permiso para ver este partido' });
        }

        if (req.usuario.rol === 'ADMIN') {
        const torneo = await Torneo.findByPk(partido.torneo_id);
        if (!torneo || torneo.adminId !== req.usuario.id)
            return res.status(403).json({ msg: 'No autorizado sobre este partido' });
        }

        res.json(partido);
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error obteniendo partido' });
    }
};