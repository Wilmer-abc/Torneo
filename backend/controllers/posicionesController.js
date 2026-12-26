// controllers/posicionesController.js
const { sequelize } = require('../config/database');
const { QueryTypes } = require('sequelize');
const Partido = require('../models/Partido');
const Equipo = require('../models/Equipo');
const Posicion = require('../models/Posicion');

// ============================================================
// 1. TABLA DE POSICIONES (calculada en vivo desde partidos)
// GET /api/posiciones/torneo/:torneoId
// ============================================================
exports.obtenerTabla = async (req, res) => {
  try {
    const { torneoId } = req.params;

    // Equipos del torneo
    const equipos = await Equipo.findAll({
      where: { torneo_id: torneoId },
      attributes: ['id', 'nombre', 'logo']
    });

    if (equipos.length === 0) {
      return res.json({ tabla: [], ultimos: {} });
    }

    // Partidos jugados (con goles definidos)
    const partidos = await Partido.findAll({
      where: {
        torneo_id: torneoId,
        estado: 'finalizado'
      },
      order: [['fecha', 'ASC'], ['hora', 'ASC'], ['id', 'ASC']]
    });

    // Inicializar stats por equipo
    const stats = {};
    equipos.forEach(e => {
      stats[e.id] = {
        equipo_id: e.id,
        nombre: e.nombre,
        logo: e.logo || null,
        pj: 0, pg: 0, pe: 0, pp: 0,
        gf: 0, gc: 0, dg: 0, puntos: 0,
        forma: [] // 🟢🔴🟡
      };
    });

    // Procesar partidos
    for (const p of partidos) {
      const gl = Number(p.goles_local || 0);
      const gv = Number(p.goles_visitante || 0);

      const local = stats[p.equipo_local];
      const visita = stats[p.equipo_visitante];
      if (!local || !visita) continue;

      local.pj++; visita.pj++;
      local.gf += gl; local.gc += gv;
      visita.gf += gv; visita.gc += gl;

      if (gl > gv) {
        local.pg++; local.puntos += 3;
        visita.pp++;
        local.forma.push('G'); visita.forma.push('P');
      } else if (gl < gv) {
        visita.pg++; visita.puntos += 3;
        local.pp++;
        visita.forma.push('G'); local.forma.push('P');
      } else {
        local.pe++; visita.pe++;
        local.puntos += 1; visita.puntos += 1;
        local.forma.push('E'); visita.forma.push('E');
      }
    }

    // Calcular DG y quedarnos con últimos 5
    const tabla = Object.values(stats).map(s => {
      s.dg = s.gf - s.gc;
      const ultimos5 = s.forma.slice(-5);
      return {
        ...s,
        forma: ultimos5 // últimos 5 (más reciente al final)
      };
    });

    // Ordenar: puntos, dg, gf, nombre
    tabla.sort((a, b) => {
      if (b.puntos !== a.puntos) return b.puntos - a.puntos;
      if (b.dg !== a.dg) return b.dg - a.dg;
      if (b.gf !== a.gf) return b.gf - a.gf;
      return a.nombre.localeCompare(b.nombre);
    });

    res.json({ tabla });
  } catch (error) {
    console.error('❌ Error obteniendo tabla:', error);
    res.status(500).json({ msg: 'Error obteniendo tabla de posiciones' });
  }
};

// ============================================================
// 2. RECALCULAR Y PERSISTIR EN `posiciones`
// POST /api/posiciones/torneo/:torneoId/recalcular
// ============================================================
exports.recalcular = async (req, res) => {
  try {
    const { torneoId } = req.params;

    // Reutiliza la lógica llamando al obtenerTabla internamente
    const equipos = await Equipo.findAll({ where: { torneo_id: torneoId } });
    const partidos = await Partido.findAll({
      where: { torneo_id: torneoId, estado: 'finalizado' }
    });

    const stats = {};
    equipos.forEach(e => {
      stats[e.id] = {
        torneo_id: torneoId,
        equipo_id: e.id,
        pj: 0, pg: 0, pe: 0, pp: 0,
        gf: 0, gc: 0, dg: 0, puntos: 0
      };
    });

    for (const p of partidos) {
      const gl = Number(p.goles_local || 0);
      const gv = Number(p.goles_visitante || 0);
      const local = stats[p.equipo_local];
      const visita = stats[p.equipo_visitante];
      if (!local || !visita) continue;

      local.pj++; visita.pj++;
      local.gf += gl; local.gc += gv;
      visita.gf += gv; visita.gc += gl;

      if (gl > gv) { local.pg++; local.puntos += 3; visita.pp++; }
      else if (gl < gv) { visita.pg++; visita.puntos += 3; local.pp++; }
      else { local.pe++; visita.pe++; local.puntos += 1; visita.puntos += 1; }
    }

    // Upsert en posiciones
    for (const s of Object.values(stats)) {
      s.dg = s.gf - s.gc;
      const [row, created] = await Posicion.findOrCreate({
        where: { torneo_id: torneoId, equipo_id: s.equipo_id },
        defaults: s
      });
      if (!created) await row.update(s);
    }

    res.json({ msg: 'Tabla recalculada', total: Object.keys(stats).length });
  } catch (error) {
    console.error('❌ Error recalculando:', error);
    res.status(500).json({ msg: 'Error recalculando posiciones' });
  }
};