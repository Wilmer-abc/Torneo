// inscripcionesController.js
const crypto = require('crypto');
const Equipo = require('../models/Equipo');
const Jugador = require('../models/Jugador');
const Torneo = require('../models/Torneo');
const InscripcionPublica = require('../models/InscripcionPublica');

// ============================================
// GENERAR CÓDIGO DE INSCRIPCIÓN (admin)
// ============================================
exports.generarCodigo = async (req, res) => {
    try {
        const { torneoId } = req.params;

        const torneo = await Torneo.findByPk(torneoId);
        if (!torneo) return res.status(404).json({ msg: 'Torneo no encontrado' });
        if (req.usuario.rol === 'ADMIN' && torneo.adminId !== req.usuario.id)
        return res.status(403).json({ msg: 'No autorizado sobre este torneo' });

        // Buscar si ya existe uno activo
        let inscripcion = await InscripcionPublica.findOne({
            where: { torneo_id: torneoId, activa: true }
        });

        if (inscripcion) {
            return res.json({
                msg: 'Ya existe un código activo',
                inscripcion
            });
        }

        // Generar código: "COPA2026-A3F8"
        const prefijo = torneo.nombre
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '')
            .substring(0, 8);
        const anio = torneo.anio;
        const random = crypto.randomBytes(2).toString('hex').toUpperCase();
        const codigo = `${prefijo}${anio}-${random}`;

        inscripcion = await InscripcionPublica.create({
            torneo_id: torneoId,
            codigo,
            activa: true
        });

        res.json({
            msg: 'Código generado',
            inscripcion
        });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error generando código' });
    }
};

// ============================================
// OBTENER INFO DE INSCRIPCIÓN (público)
// ============================================
exports.obtenerInscripcion = async (req, res) => {
    try {
        const { codigo } = req.params;

        const inscripcion = await InscripcionPublica.findOne({
            where: { codigo, activa: true },
            include: [{
                model: Torneo,
                as: 'torneo',
                attributes: ['id', 'nombre', 'anio', 'costo_inscripcion', 'fecha_inicio', 'fecha_fin', 'estado']
            }]
        });

        if (!inscripcion) {
            return res.status(404).json({ msg: 'Código de inscripción inválido o inactivo' });
        }

        // Verificar fecha límite
        if (inscripcion.fecha_limite) {
            const hoy = new Date();
            const limite = new Date(inscripcion.fecha_limite);
            if (hoy > limite) {
                return res.status(400).json({ msg: 'El plazo de inscripción ha terminado' });
            }
        }

        // Verificar que el torneo esté en inscripción
        if (inscripcion.torneo.estado !== 'inscripcion') {
            return res.status(400).json({ msg: 'Este torneo ya no acepta inscripciones' });
        }

        res.json(inscripcion);
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error obteniendo inscripción' });
    }
};

// ============================================
// REGISTRAR EQUIPO (público — sin login)
// ============================================
exports.registrarEquipo = async (req, res) => {
    try {
        const { codigo } = req.params;
        const {
            nombre,
            delegado,
            telefono,
            email,
            capitan,
            color_principal,
            color_secundario,
            logo,
            jugadores
        } = req.body;

        // Validaciones
        if (!nombre || !delegado || !telefono) {
            return res.status(400).json({ msg: 'Nombre, delegado y teléfono son obligatorios' });
        }

        // Verificar código
        const inscripcion = await InscripcionPublica.findOne({
            where: { codigo, activa: true }
        });

        if (!inscripcion) {
            return res.status(404).json({ msg: 'Código de inscripción inválido' });
        }

        // Verificar duplicado de equipo
        const existe = await Equipo.findOne({
            where: { torneo_id: inscripcion.torneo_id, nombre: nombre.trim() }
        });

        if (existe) {
            return res.status(400).json({
                msg: `Ya existe un equipo con el nombre "${nombre}" en este torneo`
            });
        }

        // Crear equipo con estado pendiente
        const equipo = await Equipo.create({
            torneo_id: inscripcion.torneo_id,
            nombre: nombre.trim(),
            delegado,
            telefono,
            email: email || null,
            capitan: capitan || null,
            color_principal: color_principal || null,
            color_secundario: color_secundario || null,
            logo: logo || null,
            estado_inscripcion: 'pendiente',   // 👈 requiere aprobación del admin
            estado: 'activo'
        });

        // Crear jugadores
        if (jugadores && Array.isArray(jugadores) && jugadores.length > 0) {
            const jugadoresData = jugadores
                .filter(j => j.nombre)
                .map(j => ({
                    equipo_id: equipo.id,
                    nombre: j.nombre,
                    dorsal: j.dorsal || null,
                    posicion: j.posicion || null,
                    es_capitan: j.es_capitan || false,
                    activo: true
                }));

            await Jugador.bulkCreate(jugadoresData);
        }

        console.log(`✅ Equipo inscrito (pendiente): ${nombre} → ${inscripcion.torneo_id}`);

        res.json({
            msg: 'Inscripción enviada. El coordinador revisará tu equipo pronto.',
            equipo: {
                id: equipo.id,
                nombre: equipo.nombre,
                estado_inscripcion: equipo.estado_inscripcion
            }
        });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error registrando equipo', error: error.message });
    }
};


exports.estadoEquipoPorCodigo = async (req, res) => {
  try {
    const { codigo, equipoId } = req.params;

    const inscripcion = await InscripcionPublica.findOne({ where: { codigo, activa: true } });
    if (!inscripcion) return res.status(404).json({ msg: 'Código inválido' });

    const equipo = await Equipo.findOne({
      where: { id: equipoId, torneo_id: inscripcion.torneo_id }
    });
    if (!equipo) return res.status(404).json({ msg: 'Equipo no encontrado' });

    const torneo = await Torneo.findByPk(inscripcion.torneo_id);
    const pagos = await PagoEquipo.findAll({
      where: { equipo_id: equipo.id, torneo_id: inscripcion.torneo_id, estado: 'confirmado' }
    });
    const pagado = pagos.reduce((s, p) => s + Number(p.monto || 0), 0);
    const costo = Number(torneo.costo_inscripcion || 0);

    res.json({
      equipo: { id: equipo.id, nombre: equipo.nombre, estado_inscripcion: equipo.estado_inscripcion },
      torneo: { nombre: torneo.nombre, costo_inscripcion: costo },
      total_pagado: pagado,
      saldo: Math.max(costo - pagado, 0),
      estado_pago: pagado <= 0 ? 'sin_pago' : (pagado < costo ? 'parcial' : 'pagado'),
      pagos: pagos.map(p => ({
        id: p.id, monto: p.monto, fecha: p.fecha,
        metodo_pago: p.metodo_pago, referencia: p.referencia
      }))
    });
  } catch (error) {
    console.error('❌ Error estado equipo:', error);
    res.status(500).json({ msg: 'Error consultando estado' });
  }
};