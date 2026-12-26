// controllers/goleadoresController.js
const { sequelize } = require('../config/database');
const { QueryTypes } = require('sequelize');

// ============================================================
// 1. TABLA DE GOLEADORES (calculada en vivo desde goles)
// GET /api/goleadores/torneo/:torneoId
// ============================================================
exports.obtenerGoleadores = async (req, res) => {
  try {
    const { torneoId } = req.params;
    const { equipoId } = req.query; // filtro opcional

    let sql = `
      SELECT
        j.id            AS jugador_id,
        j.nombre        AS jugador,
        j.dorsal        AS dorsal,
        j.posicion      AS posicion,
        e.id            AS equipo_id,
        e.nombre        AS equipo,
        COUNT(g.id)     AS goles,
        COUNT(DISTINCT p.id) AS partidos
      FROM goles g
      INNER JOIN partidos p ON p.id = g.partido_id
      INNER JOIN jugadores j ON j.id = g.jugador_id
      INNER JOIN equipos e ON e.id = j.equipo_id
      WHERE p.torneo_id = :torneoId
        AND p.estado = 'finalizado'
        ${equipoId ? 'AND e.id = :equipoId' : ''}
      GROUP BY j.id, j.nombre, j.dorsal, j.posicion, e.id, e.nombre
      HAVING goles > 0
      ORDER BY goles DESC, j.nombre ASC
    `;

    const replacements = { torneoId };
    if (equipoId) replacements.equipoId = equipoId;

    const rows = await sequelize.query(sql, {
      replacements,
      type: QueryTypes.SELECT
    });

    // Ranking con empates (misma cantidad de goles = misma posición)
    let rank = 0;
    let prevGoles = null;
    const goleadores = rows.map((r, idx) => {
      const goles = Number(r.goles);
      if (goles !== prevGoles) {
        rank = idx + 1;
        prevGoles = goles;
      }
      return { ...r, goles, partidos: Number(r.partidos), rank };
    });

    res.json({ goleadores });
  } catch (error) {
    console.error('❌ Error obteniendo goleadores:', error);
    res.status(500).json({ msg: 'Error obteniendo goleadores' });
  }
};

// ============================================================
// 2. RECALCULAR Y PERSISTIR EN `goleadores`
// POST /api/goleadores/torneo/:torneoId/recalcular
// ============================================================
exports.recalcular = async (req, res) => {
  try {
    const { torneoId } = req.params;

    const sql = `
      SELECT
        j.id        AS jugador_id,
        e.id        AS equipo_id,
        COUNT(g.id) AS goles
      FROM goles g
      INNER JOIN partidos p ON p.id = g.partido_id
      INNER JOIN jugadores j ON j.id = g.jugador_id
      INNER JOIN equipos e ON e.id = j.equipo_id
      WHERE p.torneo_id = :torneoId
        AND p.estado = 'finalizado'
      GROUP BY j.id, e.id
      HAVING goles > 0
    `;

    const rows = await sequelize.query(sql, {
      replacements: { torneoId },
      type: QueryTypes.SELECT
    });

    // Upsert manual en goleadores
    for (const r of rows) {
      const [existente] = await sequelize.query(
        'SELECT id FROM goleadores WHERE torneo_id = :torneoId AND jugador_id = :jugadorId LIMIT 1',
        { replacements: { torneoId, jugadorId: r.jugador_id }, type: QueryTypes.SELECT }
      );

      if (existente) {
        await sequelize.query(
          'UPDATE goleadores SET goles = :goles, equipo_id = :equipoId WHERE id = :id',
          { replacements: { goles: r.goles, equipoId: r.equipo_id, id: existente.id }, type: QueryTypes.UPDATE }
        );
      } else {
        await sequelize.query(
          'INSERT INTO goleadores (torneo_id, jugador_id, equipo_id, goles) VALUES (:torneoId, :jugadorId, :equipoId, :goles)',
          { replacements: { torneoId, jugadorId: r.jugador_id, equipoId: r.equipo_id, goles: r.goles }, type: QueryTypes.INSERT }
        );
      }
    }

    res.json({ msg: 'Goleadores recalculados', total: rows.length });
  } catch (error) {
    console.error('❌ Error recalculando goleadores:', error);
    res.status(500).json({ msg: 'Error recalculando goleadores' });
  }
};