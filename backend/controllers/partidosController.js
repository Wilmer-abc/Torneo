// partidosController.js
const Partido = require('../models/Partido');
const Equipo = require('../models/Equipo');
const HorarioDisponible = require('../models/HorarioDisponible');
const Torneo = require('../models/Torneo');
const Usuario = require('../models/Usuario');
const { Op } = require('sequelize');

// ============================================
// HELPERS
// ============================================
const DIAS_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

function getDiaSemana(fechaStr) {
    const fecha = new Date(fechaStr + 'T12:00:00');
    return DIAS_SEMANA[fecha.getDay()];
}

async function verificarDuenoTorneo(req, torneoId) {
  if (req.usuario.rol !== 'ADMIN') return true;
  const torneo = await Torneo.findByPk(torneoId);
  return torneo && torneo.adminId === req.usuario.id;
}

function getSiguienteFecha(diaSemana, desdeFecha) {
    // diaSemana: 'Lunes', 'Martes', etc.
    const idxDia = DIAS_SEMANA.indexOf(diaSemana);
    if (idxDia === -1) return null;

    const fecha = new Date(desdeFecha + 'T12:00:00');
    while (fecha.getDay() !== idxDia) {
        fecha.setDate(fecha.getDate() + 1);
    }
    return fecha;
}

function formatFecha(fecha) {
    const y = fecha.getFullYear();
    const m = String(fecha.getMonth() + 1).padStart(2, '0');
    const d = String(fecha.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

// ============================================
// LISTAR PARTIDOS DE UN TORNEO
// ============================================
exports.listarPorTorneo = async (req, res) => {
    try {
        const { torneoId } = req.params;
        const { jornada, fase, equipoId } = req.query;
        const ok = await verificarDuenoTorneo(req, torneoId);
        if (!ok) return res.status(403).json({ msg: 'No autorizado sobre este torneo' });
        const where = { torneo_id: torneoId };
        if (jornada) where.jornada = jornada;
        if (fase) where.fase = fase;

        const partidos = await Partido.findAll({
            where,
            order: [['fecha', 'ASC'], ['hora', 'ASC']],
            include: [
                { model: Equipo, as: 'local', attributes: ['id', 'nombre', 'logo', 'color_principal'] },
                { model: Equipo, as: 'visitante', attributes: ['id', 'nombre', 'logo', 'color_principal'] },
                { model: Usuario, as: 'arbitro', attributes: ['id', 'nombre'], required: false }
            ]
        });

        // Si filtran por equipo
        const filtrados = equipoId
            ? partidos.filter(p => p.equipo_local === +equipoId || p.equipo_visitante === +equipoId)
            : partidos;

        res.json(filtrados);
    } catch (error) {
        console.error('❌ Error listando partidos:', error);
        res.status(500).json({ msg: 'Error listando partidos' });
    }
};

// ============================================
// OBTENER UN PARTIDO
// ============================================
exports.obtenerPorId = async (req, res) => {
    try {
        const { id } = req.params;

        const partido = await Partido.findByPk(id, {
            include: [
                { model: Equipo, as: 'local', attributes: ['id', 'nombre', 'logo', 'color_principal'] },
                { model: Equipo, as: 'visitante', attributes: ['id', 'nombre', 'logo', 'color_principal'] },
                { model: Usuario, as: 'arbitro', attributes: ['id', 'nombre'], required: false }
            ]
        });
        if (!partido) return res.status(404).json({ msg: 'Partido no encontrado' });

        const ok = await verificarDuenoTorneo(req, partido.torneo_id);
        if (!ok) return res.status(403).json({ msg: 'No autorizado' });

        res.json(partido);
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error obteniendo partido' });
    }
};

// ============================================
// GENERAR PARTIDOS AUTOMÁTICAMENTE (round-robin)
// ============================================
exports.generarPartidos = async (req, res) => {
    try {
        const { torneoId } = req.params;
        const { fechaInicio, incluirVuelta = false, jornadaInicial = 1 } = req.body;

        // Verificar torneo
        const torneo = await Torneo.findByPk(torneoId);
        if (!torneo) return res.status(404).json({ msg: 'Torneo no encontrado' });
        if (req.usuario.rol === 'ADMIN' && torneo.adminId !== req.usuario.id)
        return res.status(403).json({ msg: 'No autorizado sobre este torneo' });

        // Obtener equipos aprobados
        const equipos = await Equipo.findAll({
            where: {
                torneo_id: torneoId,
                estado_inscripcion: 'aprobado',
                estado: 'activo'
            }
        });

        if (equipos.length < 2) {
            return res.status(400).json({
                msg: 'Se necesitan al menos 2 equipos aprobados para generar partidos'
            });
        }

        // Obtener horarios disponibles
        const horarios = await HorarioDisponible.findAll({
            where: { torneo_id: torneoId, activo: true },
            order: [['hora', 'ASC']]
        });

        if (horarios.length === 0) {
            return res.status(400).json({
                msg: 'Debes definir horarios disponibles antes de generar partidos'
            });
        }

        // Fecha de inicio
        const fechaIni = fechaInicio || torneo.fecha_inicio || formatFecha(new Date());

        // Algoritmo round-robin (método del círculo)
        const equiposIds = equipos.map(e => e.id);
        
        // Si es impar, agregar un "BYE" (null)
        const tieneBye = equiposIds.length % 2 !== 0;
        if (tieneBye) equiposIds.push(null);

        const totalEquipos = equiposIds.length;
        const totalJornadas = totalEquipos - 1;
        const partidosPorJornada = totalEquipos / 2;

        // Estructura de jornadas
        const jornadas = [];
        const equiposRotacion = [...equiposIds];

        for (let j = 0; j < totalJornadas; j++) {
            const partidosJornada = [];
            for (let i = 0; i < partidosPorJornada; i++) {
                const local = equiposRotacion[i];
                const visitante = equiposRotacion[totalEquipos - 1 - i];
                
                if (local !== null && visitante !== null) {
                    partidosJornada.push({
                        equipo_local: local,
                        equipo_visitante: visitante
                    });
                }
            }
            jornadas.push(partidosJornada);

            // Rotar equipos (el primero queda fijo)
            const primero = equiposRotacion[0];
            const ultimo = equiposRotacion.pop();
            equiposRotacion.splice(1, 0, ultimo);
        }

        // Si hay vuelta, agregar la segunda vuelta con local/visitante invertidos
        if (incluirVuelta) {
            const jornadasVuelta = jornadas.map(jornada =>
                jornada.map(p => ({
                    equipo_local: p.equipo_visitante,
                    equipo_visitante: p.equipo_local
                }))
            );
            jornadas.push(...jornadasVuelta);
        }

        // Asignar fechas y horarios
        let fechaActual = new Date(fechaIni + 'T12:00:00');
        const partidosCreados = [];
        const partidosPorSemana = horarios.length; // máximo de partidos por día
        
        let jornadaNum = parseInt(jornadaInicial);
        let contadorPartidosSemana = 0;
        let indiceHorario = 0;

        for (const jornada of jornadas) {
            for (const p of jornada) {
                // Encontrar el siguiente horario disponible
                const horario = horarios[indiceHorario % horarios.length];
                
                // Encontrar el próximo día de esa semana
                const diaObjetivo = horario.dia_semana;
                const fechaPartido = getSiguienteFecha(diaObjetivo, formatFecha(fechaActual));

                const nuevoPartido = await Partido.create({
                    torneo_id: torneoId,
                    equipo_local: p.equipo_local,
                    equipo_visitante: p.equipo_visitante,
                    fecha: formatFecha(fechaPartido),
                    hora: horario.hora,
                    jornada: jornadaNum,
                    semana: Math.ceil(jornadaNum / 1),
                    fase: 'Regular',
                    estado: 'programado',
                    cancha: horario.cancha
                });

                partidosCreados.push(nuevoPartido);
                
                indiceHorario++;
                contadorPartidosSemana++;

                // Si ya completamos los horarios de la semana, avanzar a la siguiente
                if (contadorPartidosSemana >= partidosPorSemana) {
                    contadorPartidosSemana = 0;
                    // Avanzar una semana (7 días)
                    fechaActual = new Date(fechaPartido);
                    fechaActual.setDate(fechaActual.getDate() + 7);
                }
            }
            jornadaNum++;
        }

        console.log(`✅ ${partidosCreados.length} partidos generados para torneo ${torneoId}`);

        res.json({
            msg: `${partidosCreados.length} partidos generados`,
            total: partidosCreados.length,
            jornadas: jornadas.length
        });
    } catch (error) {
        console.error('❌ Error generando partidos:', error);
        res.status(500).json({ msg: 'Error generando partidos', error: error.message });
    }
};

// ============================================
// CREAR PARTIDO MANUAL
// ============================================
exports.crear = async (req, res) => {
    try {
        const {
            torneo_id,
            equipo_local,
            equipo_visitante,
            fecha,
            hora,
            jornada,
            fase,
            arbitro_id,
            cancha
        } = req.body;

        if (!torneo_id || !equipo_local || !equipo_visitante) {
            return res.status(400).json({ msg: 'Faltan campos obligatorios' });
        }

        if (equipo_local === equipo_visitante) {
            return res.status(400).json({ msg: 'Un equipo no puede jugar contra sí mismo' });
        }

        const partido = await Partido.create({
            torneo_id,
            equipo_local,
            equipo_visitante,
            fecha: fecha || null,
            hora: hora || null,
            jornada: jornada || 1,
            fase: fase || 'Regular',
            arbitro_id: arbitro_id || null,
            cancha: cancha || 'Principal',
            estado: 'programado'
        });
        const ok = await verificarDuenoTorneo(req, torneo_id);
        if (!ok) return res.status(403).json({ msg: 'No autorizado' });

        res.json({ msg: 'Partido creado', partido });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error creando partido' });
    }
};

// ============================================
// ASIGNAR ÁRBITRO
// ============================================
exports.asignarArbitro = async (req, res) => {
    try {
        const { id } = req.params;
        const { arbitro_id } = req.body;

        const partido = await Partido.findByPk(id);
        if (!partido) return res.status(404).json({ msg: 'Partido no encontrado' });

        const ok = await verificarDuenoTorneo(req, partido.torneo_id);
        if (!ok) return res.status(403).json({ msg: 'No autorizado' });

        // Además, el árbitro debe pertenecer al ADMIN
        if (arbitro_id) {
        const arbitro = await Usuario.findByPk(arbitro_id);
        if (!arbitro || arbitro.rol !== 'ARBITRO')
            return res.status(400).json({ msg: 'Árbitro inválido' });
        if (req.usuario.rol === 'ADMIN' && arbitro.adminId !== req.usuario.id)
            return res.status(403).json({ msg: 'Árbitro no pertenece a tu organización' });
        }

        await partido.update({ arbitro_id: arbitro_id || null });

        res.json({ msg: 'Árbitro asignado', partido });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error asignando árbitro' });
    }
};

// ============================================
// ACTUALIZAR PARTIDO
// ============================================
exports.actualizar = async (req, res) => {
    try {
        const { id } = req.params;
        const partido = await Partido.findByPk(id);
        if (!partido) return res.status(404).json({ msg: 'Partido no encontrado' });

        const ok = await verificarDuenoTorneo(req, partido.torneo_id);
        if (!ok) return res.status(403).json({ msg: 'No autorizado' });

        if (partido.acta_cerrada) {
            return res.status(400).json({
                msg: 'No se puede editar un partido con acta cerrada'
            });
        }

        await partido.update(req.body);
        res.json({ msg: 'Partido actualizado', partido });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error actualizando partido' });
    }
};

// ============================================
// ELIMINAR PARTIDO
// ============================================
exports.eliminar = async (req, res) => {
    try {
        const { id } = req.params;

        const partido = await Partido.findByPk(id);
        if (!partido) return res.status(404).json({ msg: 'Partido no encontrado' });

        const ok = await verificarDuenoTorneo(req, partido.torneo_id);
        if (!ok) return res.status(403).json({ msg: 'No autorizado' });

        if (partido.acta_cerrada) {
            return res.status(400).json({
                msg: 'No se puede eliminar un partido con acta cerrada'
            });
        }

        await partido.destroy();
        res.json({ msg: 'Partido eliminado' });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error eliminando partido' });
    }
};

// ============================================
// ELIMINAR TODOS LOS PARTIDOS DE UN TORNEO
// ============================================
exports.eliminarTodos = async (req, res) => {
    try {
        const { torneoId } = req.params;

        const ok = await verificarDuenoTorneo(req, torneoId);
        if (!ok) return res.status(403).json({ msg: 'No autorizado' });
        const partidos = await Partido.findAll({ where: { torneo_id: torneoId } });
        const cerrados = partidos.filter(p => p.acta_cerrada).length;

        if (cerrados > 0) {
            return res.status(400).json({
                msg: `No se puede eliminar. Hay ${cerrados} partidos con acta cerrada`
            });
        }

        await Partido.destroy({ where: { torneo_id: torneoId } });

        res.json({ msg: `${partidos.length} partidos eliminados` });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error eliminando partidos' });
    }
};