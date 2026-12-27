// controllers/dashboardController.js
const { sequelize } = require('../config/database');
const { QueryTypes, Op } = require('sequelize');
const Torneo = require('../models/Torneo');
const Equipo = require('../models/Equipo');
const Partido = require('../models/Partido');
const Usuario = require('../models/Usuario');
const Reservacion = require('../models/Reservacion');

exports.obtenerDashboard = async (req, res) => {
  try {
    const { rol, id: adminId } = req.usuario;
    if (rol !== 'ADMIN') return res.status(403).json({ msg: 'Solo ADMIN' });

    // 1. Torneos del ADMIN (si adminId es null, no trae nada → fix en crear)
    const torneos = await Torneo.findAll({
      where: { adminId },
      order: [['id', 'DESC']]
    });
    const torneoIds = torneos.map(t => t.id);

    // 2. Equipos
    let totalEquipos = 0;
    let equiposPendientes = 0;
    if (torneoIds.length > 0) {
      totalEquipos = await Equipo.count({ where: { torneo_id: torneoIds } });
      equiposPendientes = await Equipo.count({
        where: { torneo_id: torneoIds, estado_inscripcion: 'pendiente' }
      });
    }

    // 3. Partidos pendientes (no finalizados)
    let partidosPendientes = 0;
    if (torneoIds.length > 0) {
      partidosPendientes = await Partido.count({
        where: {
          torneo_id: torneoIds,
          acta_cerrada: { [Op.ne]: 1 },
          estado: { [Op.notIn]: ['finalizado', 'jugado', 'terminado'] }
        }
      });
    }

    // 4. Equipo del ADMIN (árbitros/encargados)
    const equipoAdmin = await Usuario.findAll({
      where: { adminId, rol: ['ARBITRO', 'ENCARGADO'] },
      attributes: ['id', 'nombre', 'email', 'rol', 'estado']
    });
    const arbitrosActivos = equipoAdmin.filter(u => u.estado === 'activo').length;
    const arbitrosPendientes = equipoAdmin.filter(u => u.estado === 'pendiente').length;

    // 5. Torneos activos
    const torneosActivos = torneos.filter(t => ['inscripcion', 'en_curso'].includes(t.estado));

    // 6. Próximos partidos (5)
    let proximosPartidos = [];
    if (torneoIds.length > 0) {
      proximosPartidos = await Partido.findAll({
        where: {
          torneo_id: torneoIds,
          acta_cerrada: { [Op.ne]: 1 },
          estado: { [Op.notIn]: ['finalizado', 'jugado', 'terminado'] }
        },
        include: [
          { model: Equipo, as: 'local', attributes: ['id', 'nombre'] },
          { model: Equipo, as: 'visitante', attributes: ['id', 'nombre'] },
          { model: Usuario, as: 'arbitro', attributes: ['id', 'nombre'] }
        ],
        order: [['fecha', 'ASC'], ['hora', 'ASC']],
        limit: 5
      });
    }

    // 7. Multas acumuladas (partidos jugados/finalizados)
    let multasTotales = 0;
    if (torneoIds.length > 0) {
      const rows = await sequelize.query(`
        SELECT COALESCE(SUM(
          CASE WHEN t.tipo = 'roja' THEN te.multa_roja ELSE te.multa_amarilla END
        ), 0) AS total
        FROM tarjetas t
        INNER JOIN partidos p ON p.id = t.partido_id
        INNER JOIN torneos te ON te.id = p.torneo_id
        WHERE p.torneo_id IN (:ids)
          AND (p.acta_cerrada = 1 OR p.estado IN ('finalizado','jugado','terminado'))
      `, { replacements: { ids: torneoIds }, type: QueryTypes.SELECT });
      multasTotales = Number(rows[0]?.total || 0);
    }

    // 8. Reservaciones del ADMIN
    const hoy = new Date().toISOString().slice(0, 10);
    const inicioMes = new Date();
    inicioMes.setDate(1);
    const inicioMesStr = inicioMes.toISOString().slice(0, 10);

    const reservacionesHoy = await Reservacion.count({
      where: { creadoPor: adminId, fecha: hoy }
    });

    const reservacionesPendientes = await Reservacion.count({
      where: { creadoPor: adminId, estado: 'pendiente' }
    });

    const proximasReservaciones = await Reservacion.findAll({
      where: { creadoPor: adminId },
      order: [['fecha', 'ASC'], ['hora_inicio', 'ASC']],
      limit: 5
    });

    const ingresosReservacionesMes = await Reservacion.sum('costo', {
      where: {
        creadoPor: adminId,
        estado: 'confirmada',
        fecha: { [Op.gte]: inicioMesStr }
      }
    });

    res.json({
      kpis: {
        torneosActivos: torneosActivos.length,
        totalEquipos,
        equiposPendientes,
        partidosPendientes,
        arbitrosActivos,
        arbitrosPendientes,
        multasTotales,
        reservacionesHoy,
        reservacionesPendientes,
        ingresosReservacionesMes: Number(ingresosReservacionesMes || 0)
      },
      torneosActivos: torneosActivos.slice(0, 5),
      equipoAdmin: equipoAdmin.slice(0, 5),
      proximosPartidos,
      proximasReservaciones
    });
  } catch (error) {
    console.error('❌ Error dashboard:', error);
    res.status(500).json({ msg: 'Error obteniendo dashboard' });
  }
};