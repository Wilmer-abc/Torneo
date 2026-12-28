// controllers/pagosController.js
const { sequelize } = require('../config/database');
const { QueryTypes, Op } = require('sequelize');
const PagoEquipo = require('../models/PagoEquipo');
const Equipo = require('../models/Equipo');
const Torneo = require('../models/Torneo');

// Helper: estado de pago según costo y pagado
function calcularEstadoPago(costo, pagado) {
  const c = Number(costo || 0);
  const p = Number(pagado || 0);
  if (c === 0) return 'exonerado';
  if (p <= 0) return 'sin_pago';
  if (p < c) return 'parcial';
  return 'pagado';
}

// ============================================================
// 1. LISTAR PAGOS DE UN TORNEO (por equipo, con estado)
// GET /api/pagos/torneo/:torneoId
// ============================================================
exports.listarPorTorneo = async (req, res) => {
  try {
    const { torneoId } = req.params;
    const torneo = await Torneo.findByPk(torneoId, {
      attributes: ['id', 'nombre', 'anio', 'costo_inscripcion']
    });
    if (!torneo) return res.status(404).json({ msg: 'Torneo no encontrado' });

    const costo = Number(torneo.costo_inscripcion || 0);

    const rows = await sequelize.query(`
      SELECT
        e.id            AS equipo_id,
        e.nombre        AS equipo,
        e.delegado,
        e.telefono,
        e.estado_inscripcion,
        COALESCE(SUM(pg.monto), 0) AS total_pagado,
        COUNT(pg.id)               AS cantidad_pagos
      FROM equipos e
      LEFT JOIN pagos_equipos pg
        ON pg.equipo_id = e.id
        AND pg.torneo_id = e.torneo_id
        AND pg.estado = 'confirmado'
      WHERE e.torneo_id = :torneoId
      GROUP BY e.id, e.nombre, e.delegado, e.telefono, e.estado_inscripcion
      ORDER BY e.nombre ASC
    `, { replacements: { torneoId }, type: QueryTypes.SELECT });

    const equipos = rows.map(r => {
      const pagado = Number(r.total_pagado || 0);
      const saldo = Math.max(costo - pagado, 0);
      return {
        ...r,
        total_pagado: pagado,
        saldo,
        estado_pago: calcularEstadoPago(costo, pagado),
        cantidad_pagos: Number(r.cantidad_pagos || 0)
      };
    });

    const totales = equipos.reduce((acc, e) => {
      acc.costo_total += costo;
      acc.pagado += e.total_pagado;
      acc.saldo += e.saldo;
      return acc;
    }, { costo_total: 0, pagado: 0, saldo: 0 });
    totales.costo_total = costo * equipos.length;

    res.json({
      torneo: {
        id: torneo.id,
        nombre: torneo.nombre,
        anio: torneo.anio,
        costo_inscripcion: costo
      },
      equipos,
      totales
    });
  } catch (error) {
    console.error('❌ Error listando pagos:', error);
    res.status(500).json({ msg: 'Error listando pagos' });
  }
};

// ============================================================
// 2. HISTORIAL DE PAGOS DE UN EQUIPO
// GET /api/pagos/equipo/:equipoId
// ============================================================
exports.listarPorEquipo = async (req, res) => {
  try {
    const { equipoId } = req.params;
    const equipo = await Equipo.findByPk(equipoId, {
      attributes: ['id', 'nombre', 'torneo_id', 'delegado', 'telefono']
    });
    if (!equipo) return res.status(404).json({ msg: 'Equipo no encontrado' });

    const torneo = await Torneo.findByPk(equipo.torneo_id, {
      attributes: ['id', 'nombre', 'costo_inscripcion']
    });
    const costo = Number(torneo?.costo_inscripcion || 0);

    const pagos = await PagoEquipo.findAll({
      where: { equipo_id: equipoId, torneo_id: equipo.torneo_id },
      order: [['fecha', 'DESC'], ['id', 'DESC']]
    });

    const pagado = pagos.filter(p => p.estado === 'confirmado')
      .reduce((s, p) => s + Number(p.monto || 0), 0);

    res.json({
      equipo,
      torneo: { id: torneo.id, nombre: torneo.nombre, costo_inscripcion: costo },
      total_pagado: pagado,
      saldo: Math.max(costo - pagado, 0),
      estado_pago: calcularEstadoPago(costo, pagado),
      pagos
    });
  } catch (error) {
    console.error('❌ Error historial pagos equipo:', error);
    res.status(500).json({ msg: 'Error historial de pagos' });
  }
};

// ============================================================
// 3. REGISTRAR PAGO (ADMIN)
// POST /api/pagos
// ============================================================
exports.registrarPago = async (req, res) => {
  try {
    const { equipo_id, torneo_id, monto, fecha, metodo_pago, referencia, estado } = req.body;
    const { rol, id: userId, adminId: userAdminId } = req.usuario;

    if (!equipo_id || !torneo_id || !monto)
      return res.status(400).json({ msg: 'equipo_id, torneo_id y monto son obligatorios' });

    if (Number(monto) <= 0)
      return res.status(400).json({ msg: 'El monto debe ser mayor a 0' });

    const equipo = await Equipo.findByPk(equipo_id);
    if (!equipo || equipo.torneo_id !== Number(torneo_id))
      return res.status(400).json({ msg: 'El equipo no pertenece a ese torneo' });

    const torneo = await Torneo.findByPk(torneo_id);
    if (rol === 'ADMIN' && torneo.adminId !== userId)
      return res.status(403).json({ msg: 'No autorizado sobre este torneo' });

    const pago = await PagoEquipo.create({
      equipo_id,
      torneo_id,
      monto: Number(monto),
      fecha: fecha || new Date().toISOString().slice(0, 10),
      estado: estado || 'confirmado',
      metodo_pago: metodo_pago || 'efectivo',
      referencia: referencia || null
    });

    res.status(201).json({ msg: 'Pago registrado', pago });
  } catch (error) {
    console.error('❌ Error registrando pago:', error);
    res.status(500).json({ msg: 'Error registrando pago' });
  }
};

// ============================================================
// 4. ANULAR PAGO (ADMIN)
// PATCH /api/pagos/:id/anular
// ============================================================
exports.anularPago = async (req, res) => {
  try {
    const { id } = req.params;
    const pago = await PagoEquipo.findByPk(id);
    if (!pago) return res.status(404).json({ msg: 'Pago no encontrado' });

    await pago.update({ estado: 'anulado' });
    res.json({ msg: 'Pago anulado', pago });
  } catch (error) {
    console.error('❌ Error anulando pago:', error);
    res.status(500).json({ msg: 'Error anulando pago' });
  }
};