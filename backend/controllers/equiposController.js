// equiposController.js
const Equipo = require('../models/Equipo');
const Jugador = require('../models/Jugador');
const Torneo = require('../models/Torneo');
const { Op } = require('sequelize');

// ============================================
// Helper: verifica que el torneo pertenezca al ADMIN
// ============================================
// Helper: verifica que el torneo pertenezca al ADMIN
async function verificarDuenoTorneo(req, torneoId) {
  if (req.usuario.rol !== 'ADMIN') return true;
  const torneo = await Torneo.findByPk(torneoId);
  return torneo && torneo.adminId === req.usuario.id;
}

// ============================================
// LISTAR EQUIPOS DE UN TORNEO
// ============================================
exports.listarPorTorneo = async (req, res) => {
  try {
    const { torneoId } = req.params;

    const ok = await verificarDuenoTorneo(req, torneoId);
    if (!ok) return res.status(403).json({ msg: 'No autorizado sobre este torneo' });

    const equipos = await Equipo.findAll({ where: { torneo_id: torneoId }, order: [['nombre', 'ASC']] });

        // Agregar cantidad de jugadores
        const equiposConJugadores = await Promise.all(
            equipos.map(async (e) => {
                const totalJugadores = await Jugador.count({
                    where: { equipo_id: e.id, activo: true }
                });
                return { ...e.toJSON(), total_jugadores: totalJugadores };
            })
        );

        res.json(equiposConJugadores);
    } catch (error) {
        console.error('❌ Error listando equipos:', error);
        res.status(500).json({ msg: 'Error listando equipos' });
    }
};

// ============================================
// OBTENER UN EQUIPO CON SUS JUGADORES
// ============================================
exports.obtenerPorId = async (req, res) => {
  try {
    const { id } = req.params;

    const equipo = await Equipo.findByPk(id, {
      include: [{ model: Jugador, where: { activo: true }, required: false }]
    });
    if (!equipo) return res.status(404).json({ msg: 'Equipo no encontrado' });

    const ok = await verificarDuenoTorneo(req, equipo.torneo_id);
    if (!ok) return res.status(403).json({ msg: 'No autorizado sobre este equipo' });

    if (!equipo) return res.status(404).json({ msg: 'Equipo no encontrado' });

    res.json(equipo);
  } catch (error) {
    console.error('❌ Error obteniendo equipo:', error);
    res.status(500).json({ msg: 'Error obteniendo equipo' });
  }
};

// ============================================
// CREAR EQUIPO (desde el admin)
// ============================================
exports.crear = async (req, res) => {
    try {
        const {
            torneo_id,
            nombre,
            delegado,
            telefono,
            // email,
            capitan,
            color_principal,
            color_secundario,
            logo,
            jugadores
        } = req.body;

        if (!torneo_id || !nombre) {
            return res.status(400).json({ msg: 'El torneo y el nombre son obligatorios' });
        }

        // Verificar que el torneo exista
        const torneo = await Torneo.findByPk(torneo_id);
        if (!torneo) return res.status(404).json({ msg: 'Torneo no encontrado' });
        if (req.usuario.rol === 'ADMIN' && torneo.adminId !== req.usuario.id)
        return res.status(403).json({ msg: 'No autorizado sobre este torneo' });

        // Verificar que no exista un equipo con el mismo nombre en el torneo
        const existe = await Equipo.findOne({
            where: { torneo_id, nombre: nombre.trim() }
        });

        if (existe) {
            return res.status(400).json({
                msg: `Ya existe un equipo "${nombre}" en este torneo`
            });
        }

        // Crear equipo (aprobado directamente cuando lo crea el admin)
        const nuevoEquipo = await Equipo.create({
            torneo_id,
            nombre: nombre.trim(),
            delegado,
            telefono,
            // email,
            capitan,
            color_principal,
            color_secundario,
            logo,
            estado_inscripcion: 'aprobado',   // admin lo crea aprobado
            estado: 'activo'
        });

        // Crear jugadores si vienen
        if (jugadores && Array.isArray(jugadores) && jugadores.length > 0) {
            const jugadoresData = jugadores
                .filter(j => j.nombre)
                .map(j => ({
                    equipo_id: nuevoEquipo.id,
                    nombre: j.nombre,
                    dorsal: j.dorsal || null,
                    posicion: j.posicion || null,
                    es_capitan: j.es_capitan || false,
                    activo: true
                }));

            await Jugador.bulkCreate(jugadoresData);
        }

        console.log(`✅ Equipo creado: ${nombre}`);

        res.json({
            msg: 'Equipo creado',
            equipo: nuevoEquipo
        });
    } catch (error) {
        console.error('❌ Error creando equipo:', error);
        res.status(500).json({ msg: 'Error creando equipo', error: error.message });
    }
};

// ============================================
// ACTUALIZAR EQUIPO
// ============================================
exports.actualizar = async (req, res) => {
  try {
    const { id } = req.params;
    const { jugadores, ...dataEquipo } = req.body;

    const equipo = await Equipo.findByPk(id);
    if (!equipo) return res.status(404).json({ msg: 'Equipo no encontrado' });

    const ok = await verificarDuenoTorneo(req, equipo.torneo_id);
    if (!ok) return res.status(403).json({ msg: 'No autorizado sobre este equipo' });

    // 1. Actualizar datos del equipo
    await equipo.update(dataEquipo);

    // 2. Sincronizar jugadores si vienen en el body
    if (Array.isArray(jugadores)) {
      const existentes = await Jugador.findAll({
        where: { equipo_id: id, activo: true }
      });

      const idsEnviados = jugadores
        .filter(j => j.id)
        .map(j => Number(j.id));

      // 2.1 Soft-delete de los que ya no vienen
      for (const ex of existentes) {
        if (!idsEnviados.includes(ex.id)) {
          await ex.update({ activo: false });
        }
      }

      // 2.2 Crear o actualizar
      for (const j of jugadores) {
        if (!j.nombre || !j.nombre.trim()) continue;

        if (j.id) {
          const ex = await Jugador.findByPk(j.id);
          if (ex) {
            await ex.update({
              nombre: j.nombre.trim(),
              dorsal: j.dorsal || null,
              posicion: j.posicion || null,
              es_capitan: j.es_capitan || false
            });
          }
        } else {
          await Jugador.create({
            equipo_id: id,
            nombre: j.nombre.trim(),
            dorsal: j.dorsal || null,
            posicion: j.posicion || null,
            es_capitan: j.es_capitan || false,
            activo: true
          });
        }
      }
    }

    res.json({ msg: 'Equipo actualizado', equipo });
  } catch (error) {
    console.error('❌ Error actualizando equipo:', error);
    res.status(500).json({ msg: 'Error actualizando equipo', error: error.message });
  }
};

// ============================================
// APROBAR / RECHAZAR EQUIPO
// ============================================
exports.cambiarEstadoInscripcion = async (req, res) => {
    try {
        const { id } = req.params;
        const { estado_inscripcion, observaciones } = req.body;

        if (!['pendiente', 'aprobado', 'rechazado'].includes(estado_inscripcion)) {
            return res.status(400).json({ msg: 'Estado inválido' });
        }

        const equipo = await Equipo.findByPk(id);
        if (!equipo) return res.status(404).json({ msg: 'Equipo no encontrado' });

        const ok = await verificarDuenoTorneo(req, equipo.torneo_id);
        if (!ok) return res.status(403).json({ msg: 'No autorizado' });

        await equipo.update({
            estado_inscripcion,
            observaciones: observaciones || equipo.observaciones
        });

        console.log(`✅ Equipo ${equipo.nombre} → ${estado_inscripcion}`);

        res.json({ msg: `Equipo ${estado_inscripcion}`, equipo });
    } catch (error) {
        console.error('❌ Error cambiando estado:', error);
        res.status(500).json({ msg: 'Error cambiando estado' });
    }
};

// ============================================
// ELIMINAR EQUIPO
// ============================================
exports.eliminar = async (req, res) => {
    try {
        const { id } = req.params;

        const equipo = await Equipo.findByPk(id);
        if (!equipo) return res.status(404).json({ msg: 'Equipo no encontrado' });

        const ok = await verificarDuenoTorneo(req, equipo.torneo_id);
        if (!ok) return res.status(403).json({ msg: 'No autorizado' });

        // Eliminar jugadores primero
        await Jugador.destroy({ where: { equipo_id: id } });

        // Eliminar equipo
        await equipo.destroy();

        res.json({ msg: 'Equipo eliminado' });
    } catch (error) {
        console.error('❌ Error eliminando equipo:', error);
        res.status(500).json({ msg: 'Error eliminando equipo' });
    }
};

// ============================================
// JUGADORES — CRUD
// ============================================
exports.listarJugadores = async (req, res) => {
    try {
        const equipo = await Equipo.findByPk(equipoId);
        if (!equipo) return res.status(404).json({ msg: 'Equipo no encontrado' });

        const ok = await verificarDuenoTorneo(req, equipo.torneo_id);
        if (!ok) return res.status(403).json({ msg: 'No autorizado' });
                const jugadores = await Jugador.findAll({
            where: { equipo_id: equipoId, activo: true },
            order: [['dorsal', 'ASC'], ['nombre', 'ASC']]
        });
        res.json(jugadores);
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error listando jugadores' });
    }
};

exports.crearJugador = async (req, res) => {
    try {
        const { equipoId } = req.params;
        const data = req.body;

        const equipo = await Equipo.findByPk(equipoId);
        if (!equipo) return res.status(404).json({ msg: 'Equipo no encontrado' });

        const ok = await verificarDuenoTorneo(req, equipo.torneo_id);
        if (!ok) return res.status(403).json({ msg: 'No autorizado' });

        const jugador = await Jugador.create({
            equipo_id: equipoId,
            nombre: data.nombre,
            dorsal: data.dorsal,
            posicion: data.posicion,
            es_capitan: data.es_capitan || false,
            activo: true
        });

        res.json({ msg: 'Jugador creado', jugador });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error creando jugador' });
    }
};

exports.actualizarJugador = async (req, res) => {
    try {
        const { id } = req.params;
        const equipo = await Equipo.findByPk(equipoId);
        if (!equipo) return res.status(404).json({ msg: 'Equipo no encontrado' });

        const ok = await verificarDuenoTorneo(req, equipo.torneo_id);
        if (!ok) return res.status(403).json({ msg: 'No autorizado' });
                await jugador.update(req.body);
        res.json({ msg: 'Jugador actualizado', jugador });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error actualizando jugador' });
    }
};

exports.eliminarJugador = async (req, res) => {
    try {
        const { id } = req.params;
        const equipo = await Equipo.findByPk(equipoId);
        if (!equipo) return res.status(404).json({ msg: 'Equipo no encontrado' });

        const ok = await verificarDuenoTorneo(req, equipo.torneo_id);
        if (!ok) return res.status(403).json({ msg: 'No autorizado' });
                await jugador.update({ activo: false });   // soft delete
        res.json({ msg: 'Jugador desactivado' });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error eliminando jugador' });
    }
};