// controllers/multasController.js
const { sequelize } = require('../config/database');
const { QueryTypes } = require('sequelize');
const Torneo = require('../models/Torneo');

// ============================================================
// 1. TABLA VIVA (solo pendientes, agrupadas por jugador)
// GET /api/multas/torneo/:torneoId
// ============================================================
exports.obtenerMultas = async (req, res) => {
  try {
    const { torneoId } = req.params;
    const { equipoId } = req.query;

    const torneo = await Torneo.findByPk(torneoId, {
      attributes: ['id', 'nombre', 'anio', 'multa_amarilla', 'multa_roja']
    });
    if (!torneo) return res.status(404).json({ msg: 'Torneo no encontrado' });

    const sql = `
      SELECT
        j.id        AS jugador_id,
        j.nombre    AS jugador,
        j.dorsal    AS dorsal,
        e.id        AS equipo_id,
        e.nombre    AS equipo,
        SUM(CASE WHEN m.tipo = 'amarilla' THEN 1 ELSE 0 END) AS amarillas,
        SUM(CASE WHEN m.tipo = 'roja'     THEN 1 ELSE 0 END) AS rojas,
        SUM(CASE WHEN m.tipo = 'amarilla' THEN m.monto ELSE 0 END) AS monto_amarillas,
        SUM(CASE WHEN m.tipo = 'roja'     THEN m.monto ELSE 0 END) AS monto_rojas,
        SUM(m.monto) AS total
      FROM multas m
      INNER JOIN partidos p ON p.id = m.partido_id
      INNER JOIN jugadores j ON j.id = m.jugador_id
      INNER JOIN equipos e ON e.id = j.equipo_id
      WHERE p.torneo_id = :torneoId
        AND m.estado = 'pendiente'
        ${equipoId ? 'AND e.id = :equipoId' : ''}
      GROUP BY j.id, j.nombre, j.dorsal, e.id, e.nombre
      HAVING total > 0
      ORDER BY total DESC, j.nombre ASC
    `;

    const replacements = { torneoId };
    if (equipoId) replacements.equipoId = equipoId;

    const rows = await sequelize.query(sql, { replacements, type: QueryTypes.SELECT });

    const multas = rows.map(r => ({
      ...r,
      amarillas: Number(r.amarillas),
      rojas: Number(r.rojas),
      monto_amarillas: Number(r.monto_amarillas || 0),
      monto_rojas: Number(r.monto_rojas || 0),
      total: Number(r.total || 0)
    }));

    const totales = multas.reduce((acc, m) => {
      acc.amarillas += m.amarillas;
      acc.rojas += m.rojas;
      acc.monto += m.total;
      return acc;
    }, { amarillas: 0, rojas: 0, monto: 0 });

    res.json({
      torneo: {
        id: torneo.id,
        nombre: torneo.nombre,
        anio: torneo.anio,
        multa_amarilla: Number(torneo.multa_amarilla || 0),
        multa_roja: Number(torneo.multa_roja || 0)
      },
      multas,
      totales
    });
  } catch (error) {
    console.error('❌ Error obteniendo multas:', error);
    res.status(500).json({ msg: 'Error obteniendo multas' });
  }
};

// ============================================================
// 2. HISTORIAL COMPLETO (pendientes + pagadas + canceladas)
// GET /api/multas/torneo/:torneoId/historial
// ============================================================
exports.obtenerHistorial = async (req, res) => {
  try {
    const { torneoId } = req.params;
    const { equipoId, estado } = req.query;

    const torneo = await Torneo.findByPk(torneoId, {
      attributes: ['id', 'nombre', 'anio', 'multa_amarilla', 'multa_roja']
    });
    if (!torneo) return res.status(404).json({ msg: 'Torneo no encontrado' });

    const filtros = ['p.torneo_id = :torneoId'];
    const replacements = { torneoId };
    if (equipoId) { filtros.push('e.id = :equipoId'); replacements.equipoId = equipoId; }
    if (estado) { filtros.push('m.estado = :estado'); replacements.estado = estado; }

    const sql = `
      SELECT
        m.id              AS multa_id,
        m.tipo,
        m.monto,
        m.estado,
        m.fecha_pago,
        m.fecha_cancelacion,
        m.motivo_cancelacion,
        j.id              AS jugador_id,
        j.nombre          AS jugador,
        j.dorsal,
        e.id              AS equipo_id,
        e.nombre          AS equipo,
        p.id              AS partido_id,
        p.fecha           AS partido_fecha,
        p.jornada,
        p.fase,
        local.nombre      AS local,
        visita.nombre     AS visitante
      FROM multas m
      INNER JOIN partidos p   ON p.id = m.partido_id
      INNER JOIN jugadores j  ON j.id = m.jugador_id
      INNER JOIN equipos e    ON e.id = j.equipo_id
      INNER JOIN equipos local  ON local.id = p.equipo_local
      INNER JOIN equipos visita ON visita.id = p.equipo_visitante
      WHERE ${filtros.join(' AND ')}
      ORDER BY p.fecha ASC, p.hora ASC, j.nombre ASC
    `;

    const rows = await sequelize.query(sql, { replacements, type: QueryTypes.SELECT });

    const historial = rows.map(r => ({
      multa_id: r.multa_id,
      tipo: r.tipo,
      monto: Number(r.monto || 0),
      estado: r.estado,
      fecha_pago: r.fecha_pago,
      fecha_cancelacion: r.fecha_cancelacion,
      motivo_cancelacion: r.motivo_cancelacion,
      jugador_id: r.jugador_id,
      jugador: r.jugador,
      dorsal: r.dorsal,
      equipo_id: r.equipo_id,
      equipo: r.equipo,
      partido_id: r.partido_id,
      partido_fecha: r.partido_fecha,
      jornada: r.jornada,
      fase: r.fase,
      local: r.local,
      visitante: r.visitante
    }));

    // Totales por estado
    const totales = historial.reduce((acc, h) => {
      acc.total += 1;
      acc.monto_total += h.monto;
      if (h.estado === 'pendiente') { acc.pendientes += 1; acc.monto_pendiente += h.monto; }
      if (h.estado === 'pagada')    { acc.pagadas += 1;    acc.monto_pagado += h.monto; }
      if (h.estado === 'cancelada') { acc.canceladas += 1; acc.monto_cancelado += h.monto; }
      return acc;
    }, {
      total: 0, monto_total: 0,
      pendientes: 0, monto_pendiente: 0,
      pagadas: 0, monto_pagado: 0,
      canceladas: 0, monto_cancelado: 0
    });

    res.json({
      torneo: {
        id: torneo.id,
        nombre: torneo.nombre,
        anio: torneo.anio,
        multa_amarilla: Number(torneo.multa_amarilla || 0),
        multa_roja: Number(torneo.multa_roja || 0)
      },
      totales,
      historial
    });
  } catch (error) {
    console.error('❌ Error historial multas:', error);
    res.status(500).json({ msg: 'Error obteniendo historial de multas' });
  }
};

// ============================================================
// 3. PAGAR MULTAS DE UN JUGADOR EN UN TORNEO
// PATCH /api/multas/torneo/:torneoId/jugador/:jugadorId/pagar
// ============================================================
exports.pagarMultasJugador = async (req, res) => {
  try {
    const { torneoId, jugadorId } = req.params;

    const result = await sequelize.query(`
      UPDATE multas m
      INNER JOIN partidos p ON p.id = m.partido_id
      SET m.estado = 'pagada', m.fecha_pago = NOW()
      WHERE p.torneo_id = :torneoId
        AND m.jugador_id = :jugadorId
        AND m.estado = 'pendiente'
    `, { replacements: { torneoId, jugadorId }, type: QueryTypes.UPDATE });

    // ResultSetHeader: puede venir como [result, meta] o directo, según dialecto
    const affected = Array.isArray(result) ? result[0]?.affectedRows : result?.affectedRows;

    res.json({ msg: 'Multas marcadas como pagadas', afectadas: affected ?? 0 });
  } catch (error) {
    console.error('❌ Error pagando multas:', error);
    res.status(500).json({ msg: 'Error pagando multas' });
  }
};

// ============================================================
// 4. CANCELAR MULTAS DE UN JUGADOR EN UN TORNEO
// PATCH /api/multas/torneo/:torneoId/jugador/:jugadorId/cancelar
// ============================================================
exports.cancelarMultasJugador = async (req, res) => {
  try {
    const { torneoId, jugadorId } = req.params;
    const { motivo } = req.body;

    const result = await sequelize.query(`
      UPDATE multas m
      INNER JOIN partidos p ON p.id = m.partido_id
      SET m.estado = 'cancelada', m.fecha_cancelacion = NOW(), m.motivo_cancelacion = :motivo
      WHERE p.torneo_id = :torneoId
        AND m.jugador_id = :jugadorId
        AND m.estado = 'pendiente'
    `, { replacements: { torneoId, jugadorId, motivo: motivo || null }, type: QueryTypes.UPDATE });

    const affected = Array.isArray(result) ? result[0]?.affectedRows : result?.affectedRows;

    res.json({ msg: 'Multas canceladas', afectadas: affected ?? 0 });
  } catch (error) {
    console.error('❌ Error cancelando multas:', error);
    res.status(500).json({ msg: 'Error cancelando multas' });
  }
};

// ============================================================
// 5. RECALCULAR (regenera pendientes, no toca pagadas/canceladas)
// POST /api/multas/torneo/:torneoId/recalcular
// ============================================================
exports.recalcular = async (req, res) => {
  try {
    const { torneoId } = req.params;

    const torneo = await Torneo.findByPk(torneoId, {
      attributes: ['id', 'multa_amarilla', 'multa_roja']
    });
    if (!torneo) return res.status(404).json({ msg: 'Torneo no encontrado' });

    const multaAmarilla = Number(torneo.multa_amarilla || 0);
    const multaRoja = Number(torneo.multa_roja || 0);

    // 1. Borrar solo pendientes del torneo (las pagadas/canceladas quedan como historial)
    await sequelize.query(`
      DELETE m FROM multas m
      INNER JOIN partidos p ON p.id = m.partido_id
      WHERE p.torneo_id = :torneoId AND m.estado = 'pendiente'
    `, { replacements: { torneoId }, type: QueryTypes.DELETE });

    // 2. Traer tarjetas de partidos finalizados
    const tarjetas = await sequelize.query(`
      SELECT t.tipo, t.jugador_id, t.partido_id
      FROM tarjetas t
      INNER JOIN partidos p ON p.id = t.partido_id
      WHERE p.torneo_id = :torneoId
        AND (p.acta_cerrada = 1 OR p.estado IN ('finalizado','jugado','terminado'))
    `, { replacements: { torneoId }, type: QueryTypes.SELECT });

    // 3. Insertar nuevas pendientes
    for (const t of tarjetas) {
      const monto = t.tipo === 'roja' ? multaRoja : multaAmarilla;
      await sequelize.query(`
        INSERT INTO multas (jugador_id, partido_id, tipo, monto, estado)
        VALUES (:jugadorId, :partidoId, :tipo, :monto, 'pendiente')
      `, { replacements: { jugadorId: t.jugador_id, partidoId: t.partido_id, tipo: t.tipo, monto }, type: QueryTypes.INSERT });
    }

    res.json({ msg: 'Multas recalculadas (pendientes regeneradas)', total: tarjetas.length });
  } catch (error) {
    console.error('❌ Error recalculando multas:', error);
    res.status(500).json({ msg: 'Error recalculando multas' });
  }
};