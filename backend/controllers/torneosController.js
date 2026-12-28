// torneosController.js
const Torneo = require('../models/Torneo');
const Equipo = require('../models/Equipo');
const { Op } = require('sequelize');

// Helper: verifica que el torneo pertenezca al ADMIN logueado
function esDuenoTorneo(req, torneo) {
  if (!torneo) return false;
  // SUPER_ADMIN puede ver/editar cualquier torneo
  if (req.usuario.rol !== 'ADMIN') return true;
  return torneo.adminId === req.usuario.id;
}

// ============================================
// LISTAR TODOS LOS TORNEOS
// ============================================
exports.listar = async (req, res) => {
    try {
        const { rol, id: userId } = req.usuario;
        const where = rol === 'ADMIN' ? { adminId: userId } : {};
        const torneos = await Torneo.findAll({ where, order: [['id', 'DESC']] });

        // Agregar cantidad de equipos por torneo
        const torneosConStats = await Promise.all(
            torneos.map(async (t) => {
                const totalEquipos = await Equipo.count({
                    where: { torneo_id: t.id }
                });

                return {
                    ...t.toJSON(),
                    total_equipos: totalEquipos
                };
            })
        );

        res.json(torneosConStats);
    } catch (error) {
        console.error('❌ Error listando torneos:', error);
        res.status(500).json({ msg: 'Error listando torneos' });
    }
};

// ============================================
// OBTENER UN TORNEO POR ID
// ============================================
exports.obtenerPorId = async (req, res) => {
  try {
    const { id } = req.params;

    const torneo = await Torneo.findByPk(id);
    if (!torneo) {
      return res.status(404).json({ msg: 'Torneo no encontrado' });
    }

    if (!esDuenoTorneo(req, torneo)) {
    console.warn(`🚫 403 torneo ${id} adminId=${torneo.adminId} req.usuario.id=${req.usuario.id} rol=${req.usuario.rol}`);
    return res.status(403).json({ msg: 'No autorizado sobre este torneo' });
    }

    const totalEquipos = await Equipo.count({ where: { torneo_id: id } });

    res.json({
      ...torneo.toJSON(),
      total_equipos: totalEquipos
    });
  } catch (error) {
    console.error('❌ Error obteniendo torneo:', error);
    res.status(500).json({ msg: 'Error obteniendo torneo' });
  }
};

// ============================================
// CREAR TORNEO
// ============================================
exports.crear = async (req, res) => {
    try {
        const {
        nombre, anio, fecha_inicio, fecha_fin,
        costo_inscripcion, multa_amarilla, multa_roja, estado,
        logo_url, color_primario, color_secundario, watermark_url,
        titulo_reporte, subtitulo_reporte
        } = req.body;

        // Validaciones
        if (!nombre || !anio) {
            return res.status(400).json({ msg: 'El nombre y el año son obligatorios' });
        }

        if (fecha_inicio && fecha_fin && fecha_inicio > fecha_fin) {
            return res.status(400).json({
                msg: 'La fecha de inicio debe ser anterior a la fecha fin'
            });
        }

        await torneo.update({
        nombre: nombre || torneo.nombre,
        anio: anio || torneo.anio,
        fecha_inicio: fecha_inicio !== undefined ? fecha_inicio : torneo.fecha_inicio,
        fecha_fin: fecha_fin !== undefined ? fecha_fin : torneo.fecha_fin,
        costo_inscripcion: costo_inscripcion !== undefined ? costo_inscripcion : torneo.costo_inscripcion,
        multa_amarilla: multa_amarilla !== undefined ? multa_amarilla : torneo.multa_amarilla,
        multa_roja: multa_roja !== undefined ? multa_roja : torneo.multa_roja,
        estado: estado || torneo.estado,
        logo_url: logo_url !== undefined ? logo_url : torneo.logo_url,
        color_primario: color_primario || torneo.color_primario,
        color_secundario: color_secundario || torneo.color_secundario,
        watermark_url: watermark_url !== undefined ? watermark_url : torneo.watermark_url,
        titulo_reporte: titulo_reporte !== undefined ? titulo_reporte : torneo.titulo_reporte,
        subtitulo_reporte: subtitulo_reporte !== undefined ? subtitulo_reporte : torneo.subtitulo_reporte
        });

        // Verificar que no exista un torneo con el mismo nombre y año
        const existe = await Torneo.findOne({
            where: {
                nombre,
                anio
            }
        });

        if (existe) {
            return res.status(400).json({
                msg: `Ya existe un torneo "${nombre}" en el año ${anio}`
            });
        }

        const nuevoTorneo = await Torneo.create({
            nombre: nombre.trim(),
            anio,
            fecha_inicio: fecha_inicio || null,
            fecha_fin: fecha_fin || null,
            costo_inscripcion: costo_inscripcion || 0,
            multa_amarilla: multa_amarilla || 0,
            multa_roja: multa_roja || 0,
            estado: estado || 'inscripcion',
            adminId: req.usuario.id // Asignar el ID del usuario autenticado como admin del torneo
        });

        console.log(`✅ Torneo creado: ${nombre} ${anio}`);

        res.json({
            msg: 'Torneo creado exitosamente',
            torneo: nuevoTorneo
        });
    } catch (error) {
        console.error('❌ Error creando torneo:', error);
        res.status(500).json({ msg: 'Error creando torneo', error: error.message });
    }
};

// ============================================
// ACTUALIZAR TORNEO
// ============================================
exports.actualizar = async (req, res) => {
    try {
        const { id } = req.params;
        const {
        nombre, anio, fecha_inicio, fecha_fin,
        costo_inscripcion, multa_amarilla, multa_roja, estado,
        logo_url, color_primario, color_secundario, watermark_url,
        titulo_reporte, subtitulo_reporte
        } = req.body;

        const torneo = await Torneo.findByPk(id);
        if (!torneo) return res.status(404).json({ msg: 'Torneo no encontrado' });

        if (!esDuenoTorneo(req, torneo))
        return res.status(403).json({ msg: 'No autorizado sobre este torneo' });

        // Si cambia el nombre o año, verificar duplicado
        if (nombre && anio && (nombre !== torneo.nombre || anio !== torneo.anio)) {
            const existe = await Torneo.findOne({
                where: {
                    nombre,
                    anio,
                    id: { [Op.ne]: id }
                }
            });

            if (existe) {
                return res.status(400).json({
                    msg: `Ya existe otro torneo "${nombre}" en el año ${anio}`
                });
            }
        }

        await torneo.update({
        nombre: nombre || torneo.nombre,
        anio: anio || torneo.anio,
        fecha_inicio: fecha_inicio !== undefined ? fecha_inicio : torneo.fecha_inicio,
        fecha_fin: fecha_fin !== undefined ? fecha_fin : torneo.fecha_fin,
        costo_inscripcion: costo_inscripcion !== undefined ? costo_inscripcion : torneo.costo_inscripcion,
        multa_amarilla: multa_amarilla !== undefined ? multa_amarilla : torneo.multa_amarilla,
        multa_roja: multa_roja !== undefined ? multa_roja : torneo.multa_roja,
        estado: estado || torneo.estado,
        logo_url: logo_url !== undefined ? logo_url : torneo.logo_url,
        color_primario: color_primario || torneo.color_primario,
        color_secundario: color_secundario || torneo.color_secundario,
        watermark_url: watermark_url !== undefined ? watermark_url : torneo.watermark_url,
        titulo_reporte: titulo_reporte !== undefined ? titulo_reporte : torneo.titulo_reporte,
        subtitulo_reporte: subtitulo_reporte !== undefined ? subtitulo_reporte : torneo.subtitulo_reporte
        });

        console.log(`✏️ Torneo actualizado: ${torneo.nombre}`);

        res.json({
            msg: 'Torneo actualizado',
            torneo
        });
    } catch (error) {
        console.error('❌ Error actualizando torneo:', error);
        res.status(500).json({ msg: 'Error actualizando torneo' });
    }
};

// ============================================
// CAMBIAR ESTADO DEL TORNEO
// ============================================
exports.cambiarEstado = async (req, res) => {
    try {
        const { id } = req.params;
        const { estado } = req.body;

        const estadosValidos = ['inscripcion', 'en_curso', 'finalizado', 'cancelado'];
        if (!estadosValidos.includes(estado)) {
            return res.status(400).json({ msg: 'Estado inválido' });
        }

        const torneo = await Torneo.findByPk(id);
        if (!torneo) {
            return res.status(404).json({ msg: 'Torneo no encontrado' });
        }

        if (!esDuenoTorneo(req, torneo)) {
        return res.status(403).json({ msg: 'No autorizado sobre este torneo' });
        }

        await torneo.update({ estado });

        res.json({ msg: 'Estado actualizado', torneo });
    } catch (error) {
        console.error('❌ Error cambiando estado:', error);
        res.status(500).json({ msg: 'Error cambiando estado' });
    }
};

// ============================================
// ELIMINAR TORNEO (borrado en cascada con SQL directo)
// ============================================
exports.eliminar = async (req, res) => {
  try {
    const { id } = req.params;
    const { rol, id: userId } = req.usuario;

    const torneo = await Torneo.findByPk(id);
    if (!torneo) {
      return res.status(404).json({ msg: 'Torneo no encontrado' });
    }

    if (rol === 'ADMIN' && torneo.adminId && torneo.adminId !== userId) {
      return res.status(403).json({ msg: 'No autorizado sobre este torneo' });
    }

    if (!esDuenoTorneo(req, torneo)) {
    return res.status(403).json({ msg: 'No autorizado sobre este torneo' });
    }

    // Helper: verifica que el torneo pertenezca al ADMIN logueado
    function esDuenoTorneo(req, torneo) {
    if (!torneo) return false;
    if (req.usuario.rol !== 'ADMIN') return true; // SUPER_ADMIN puede todo
    return torneo.adminId === req.usuario.id;
    }

    const { sequelize } = require('../config/database');
    const { QueryTypes } = require('sequelize');

    const q = (sql, replacements) =>
      sequelize.query(sql, { replacements, type: QueryTypes.DELETE });

    // 1. IDs de partidos del torneo
    const partidos = await sequelize.query(
      'SELECT id FROM partidos WHERE torneo_id = :id',
      { replacements: { id }, type: QueryTypes.SELECT }
    );
    const partidoIds = partidos.map(p => p.id);

    if (partidoIds.length > 0) {
      await q('DELETE FROM goles WHERE partido_id IN (:ids)', { ids: partidoIds });
      await q('DELETE FROM tarjetas WHERE partido_id IN (:ids)', { ids: partidoIds });
      await q('DELETE FROM actas WHERE partido_id IN (:ids)', { ids: partidoIds });
      await q('DELETE FROM multas WHERE partido_id IN (:ids)', { ids: partidoIds });
    }

    // 2. Partidos
    await q('DELETE FROM partidos WHERE torneo_id = :id', { id });

    // 3. Jugadores de los equipos del torneo
    const equipos = await sequelize.query(
      'SELECT id FROM equipos WHERE torneo_id = :id',
      { replacements: { id }, type: QueryTypes.SELECT }
    );
    const equipoIds = equipos.map(e => e.id);

    if (equipoIds.length > 0) {
      await q('DELETE FROM jugadores WHERE equipo_id IN (:ids)', { ids: equipoIds });
    }

    // 4. Equipos
    await q('DELETE FROM equipos WHERE torneo_id = :id', { id });

    // 5. Tablas relacionadas al torneo (si existen)
    await q('DELETE FROM inscripciones_publicas WHERE torneo_id = :id', { id });
    await q('DELETE FROM horarios_disponibles WHERE torneo_id = :id', { id });
    await q('DELETE FROM posiciones WHERE torneo_id = :id', { id });
    await q('DELETE FROM goleadores WHERE torneo_id = :id', { id });
    await q('DELETE FROM pagos_equipos WHERE torneo_id = :id', { id });
    await q('DELETE FROM eliminatorias WHERE torneo_id = :id', { id });

    // 6. Torneo
    await torneo.destroy();

    console.log(`🗑️ Torneo eliminado en cascada: ${torneo.nombre}`);
    res.json({ msg: 'Torneo eliminado' });
  } catch (error) {
    console.error('❌ Error eliminando torneo:', error);
    res.status(500).json({ msg: 'Error eliminando torneo', error: error.message });
  }
};