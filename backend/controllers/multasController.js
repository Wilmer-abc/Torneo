// controllers/multasController.js
const { sequelize } = require('../config/database');
const { QueryTypes } = require('sequelize');
const Torneo = require('../models/Torneo');

// ============================================================
// 1. TABLA DE MULTAS (calculada en vivo desde tarjetas)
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

    const multaAmarilla = Number(torneo.multa_amarilla || 0);
    const multaRoja = Number(torneo.multa_roja || 0);

    let sql = `
      SELECT
        j.id        AS jugador_id,
        j.nombre    AS jugador,
        j.dorsal    AS dorsal,
        e.id        AS equipo_id,
        e.nombre    AS equipo,
        SUM(CASE WHEN t.tipo = 'amarilla' THEN 1 ELSE 0 END) AS amarillas,
        SUM(CASE WHEN t.tipo = 'roja'     THEN 1 ELSE 0 END) AS rojas
      FROM tarjetas t
      INNER JOIN partidos p   ON p.id = t.partido_id
      INNER JOIN jugadores j  ON j.id = t.jugador_id
      INNER JOIN equipos e    ON e.id = j.equipo_id
      WHERE p.torneo_id = :torneoId
        AND p.estado = 'finalizado'
        ${equipoId ? 'AND e.id = :equipoId' : ''}
      GROUP BY j.id, j.nombre, j.dorsal, e.id, e.nombre
      HAVING amarillas > 0 OR rojas > 0
      ORDER BY (amarillas * :multaAmarilla + rojas * :multaRoja) DESC, j.nombre ASC
    `;

    const replacements = {
      torneoId,
      multaAmarilla,
      multaRoja
    };
    if (equipoId) replacements.equipoId = equipoId;

    const rows = await sequelize.query(sql, {
      replacements,
      type: QueryTypes.SELECT
    });

    const multas = rows.map(r => {
      const amarillas = Number(r.amarillas);
      const rojas = Number(r.rojas);
      const total = amarillas * multaAmarilla + rojas * multaRoja;
      return {
        ...r,
        amarillas,
        rojas,
        monto_amarillas: amarillas * multaAmarilla,
        monto_rojas: rojas * multaRoja,
        total
      };
    });

    // Totales globales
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
        multa_amarilla: multaAmarilla,
        multa_roja: multaRoja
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
// 2. RECALCULAR Y PERSISTIR EN `multas`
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

    // Traer todas las tarjetas del torneo con su partido/jugador
    const sql = `
      SELECT
        t.id        AS tarjeta_id,
        t.tipo      AS tipo,
        t.jugador_id,
        t.partido_id,
        p.torneo_id
      FROM tarjetas t
      INNER JOIN partidos p ON p.id = t.partido_id
      WHERE p.torneo_id = :torneoId
        AND p.estado = 'finalizado'
    `;
    const tarjetas = await sequelize.query(sql, {
      replacements: { torneoId },
      type: QueryTypes.SELECT
    });

    // Borrar las multas previas del torneo (regenerar)
    await sequelize.query(
      'DELETE FROM multas WHERE partido_id IN (SELECT id FROM partidos WHERE torneo_id = :torneoId)',
      { replacements: { torneoId }, type: QueryTypes.DELETE }
    );

    // Insertar una multa por tarjeta
    for (const t of tarjetas) {
      const monto = t.tipo === 'roja' ? multaRoja : multaAmarilla;
      await sequelize.query(
        `INSERT INTO multas (jugador_id, partido_id, tipo, monto, estado)
         VALUES (:jugadorId, :partidoId, :tipo, :monto, 'pendiente')`,
        {
          replacements: {
            jugadorId: t.jugador_id,
            partidoId: t.partido_id,
            tipo: t.tipo,
            monto
          },
          type: QueryTypes.INSERT
        }
      );
    }

    res.json({ msg: 'Multas recalculadas', total: tarjetas.length });
  } catch (error) {
    console.error('❌ Error recalculando multas:', error);
    res.status(500).json({ msg: 'Error recalculando multas' });
  }
};

// ============================================================
// 3. MARCAR MULTA COMO PAGADA (opcional)
// PATCH /api/multas/:id/pagar
// ============================================================
exports.marcarPagada = async (req, res) => {
  try {
    const { id } = req.params;
    const [row] = await sequelize.query(
      'SELECT id FROM multas WHERE id = :id LIMIT 1',
      { replacements: { id }, type: QueryTypes.SELECT }
    );
    if (!row) return res.status(404).json({ msg: 'Multa no encontrada' });

    await sequelize.query(
      "UPDATE multas SET estado = 'pagada' WHERE id = :id",
      { replacements: { id }, type: QueryTypes.UPDATE }
    );

    res.json({ msg: 'Multa marcada como pagada' });
  } catch (error) {
    console.error('❌ Error marcando multa:', error);
    res.status(500).json({ msg: 'Error marcando multa' });
  }
};