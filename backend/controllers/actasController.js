// actasController.js
const Partido = require('../models/Partido');
const Equipo = require('../models/Equipo');
const Jugador = require('../models/Jugador');
const Gol = require('../models/Gol');
const Tarjeta = require('../models/Tarjeta');
const Acta = require('../models/Acta');
const Torneo = require('../models/Torneo');
const Usuario = require('../models/Usuario');
const { Op } = require('sequelize');

// ============================================
// HELPER: Actualizar tabla de posiciones
// ============================================
async function actualizarTablaPosiciones(partidoId) {
    const partido = await Partido.findByPk(partidoId);
    if (!partido) return;

    // Solo actualizar si el acta está cerrada
    if (!partido.acta_cerrada) return;

    // Aquí iría la lógica para actualizar posiciones
    // Por ahora lo dejamos como placeholder
    console.log(`📊 Actualizar tabla de posiciones del torneo ${partido.torneo_id}`);
}

// ============================================
// OBTENER ACTA DE UN PARTIDO
// ============================================
exports.obtenerActa = async (req, res) => {
    try {
        const { partidoId } = req.params;

        const partido = await Partido.findByPk(partidoId, {
            include: [
                { model: Equipo, as: 'local', attributes: ['id', 'nombre', 'logo'] },
                { model: Equipo, as: 'visitante', attributes: ['id', 'nombre', 'logo'] },
                { model: Torneo, as: 'torneo', attributes: ['id', 'nombre', 'multa_amarilla', 'multa_roja'] },
                { model: Usuario, as: 'arbitro', attributes: ['id', 'nombre'], required: false }
            ]
        });

        if (!partido) {
            return res.status(404).json({ msg: 'Partido no encontrado' });
        }

        if (req.usuario.rol === 'ADMIN') {
        const torneo = await Torneo.findByPk(partido.torneo_id);
        if (!torneo || torneo.adminId !== req.usuario.id)
            return res.status(403).json({ msg: 'No autorizado sobre este partido' });
        }

        // Obtener goles
        const goles = await Gol.findAll({
            where: { partido_id: partidoId },
            include: [
                { model: Jugador, as: 'jugador', attributes: ['id', 'nombre', 'dorsal'] }
            ],
            order: [['minuto', 'ASC']]
        });

        // Obtener tarjetas
        const tarjetas = await Tarjeta.findAll({
            where: { partido_id: partidoId },
            include: [
                { model: Jugador, as: 'jugador', attributes: ['id', 'nombre', 'dorsal'] }
            ],
            order: [['minuto', 'ASC']]
        });

        // Jugadores de cada equipo
        const jugadoresLocal = await Jugador.findAll({
            where: { equipo_id: partido.equipo_local, activo: true },
            order: [['dorsal', 'ASC']]
        });

        const jugadoresVisitante = await Jugador.findAll({
            where: { equipo_id: partido.equipo_visitante, activo: true },
            order: [['dorsal', 'ASC']]
        });

        res.json({
            partido,
            goles,
            tarjetas,
            jugadoresLocal,
            jugadoresVisitante
        });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error obteniendo acta' });
    }
};

// ============================================
// INICIAR PARTIDO
// ============================================
exports.iniciarPartido = async (req, res) => {
    try {
        const { partidoId } = req.params;
        const arbitroId = req.usuario.id;

        const partido = await Partido.findByPk(partidoId);
        if (!partido) {
            return res.status(404).json({ msg: 'Partido no encontrado' });
        }

        if (partido.arbitro_id !== arbitroId) {
            return res.status(403).json({ msg: 'No eres el árbitro asignado' });
        }

        if (partido.estado === 'en_curso') {
            return res.status(400).json({ msg: 'El partido ya está en curso' });
        }

        if (partido.acta_cerrada) {
            return res.status(400).json({ msg: 'El partido ya fue finalizado' });
        }

        await partido.update({
            estado: 'en_curso',
            hora_inicio_real: new Date()
        });

        console.log(`⚽ Partido ${partidoId} iniciado por árbitro ${arbitroId}`);

        res.json({ msg: 'Partido iniciado', partido });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error iniciando partido' });
    }
};

// ============================================
// REGISTRAR GOL
// ============================================
exports.registrarGol = async (req, res) => {
    try {
        const { partidoId } = req.params;
        const { jugador_id, equipo_id, minuto } = req.body;
        const arbitroId = req.usuario.id;

        const partido = await Partido.findByPk(partidoId);
        if (!partido) {
            return res.status(404).json({ msg: 'Partido no encontrado' });
        }

        if (partido.arbitro_id !== arbitroId) {
            return res.status(403).json({ msg: 'No eres el árbitro asignado' });
        }

        if (partido.acta_cerrada) {
            return res.status(400).json({ msg: 'El acta ya está cerrada' });
        }

        if (!jugador_id || !equipo_id || minuto === undefined) {
            return res.status(400).json({ msg: 'Faltan campos' });
        }

        // Verificar que el equipo sea uno de los dos del partido
        if (equipo_id !== partido.equipo_local && equipo_id !== partido.equipo_visitante) {
            return res.status(400).json({ msg: 'Equipo inválido para este partido' });
        }

        // Crear gol
        const gol = await Gol.create({
            partido_id: partidoId,
            jugador_id,
            equipo_id,
            minuto
        });

        // Actualizar marcador
        const esLocal = equipo_id === partido.equipo_local;
        await partido.update({
            goles_local: esLocal ? partido.goles_local + 1 : partido.goles_local,
            goles_visitante: !esLocal ? partido.goles_visitante + 1 : partido.goles_visitante
        });

        console.log(`⚽ Gol registrado: partido ${partidoId}, minuto ${minuto}`);

        res.json({ msg: 'Gol registrado', gol });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error registrando gol' });
    }
};

// ============================================
// ELIMINAR GOL (por error)
// ============================================
exports.eliminarGol = async (req, res) => {
    try {
        const { id } = req.params;
        const arbitroId = req.usuario.id;

        const gol = await Gol.findByPk(id);
        if (!gol) {
            return res.status(404).json({ msg: 'Gol no encontrado' });
        }

        const partido = await Partido.findByPk(gol.partido_id);
        if (partido.arbitro_id !== arbitroId) {
            return res.status(403).json({ msg: 'No eres el árbitro asignado' });
        }

        if (partido.acta_cerrada) {
            return res.status(400).json({ msg: 'El acta ya está cerrada' });
        }

        // Actualizar marcador
        const esLocal = gol.equipo_id === partido.equipo_local;
        await partido.update({
            goles_local: esLocal ? Math.max(0, partido.goles_local - 1) : partido.goles_local,
            goles_visitante: !esLocal ? Math.max(0, partido.goles_visitante - 1) : partido.goles_visitante
        });

        await gol.destroy();

        res.json({ msg: 'Gol eliminado' });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error eliminando gol' });
    }
};

// ============================================
// REGISTRAR TARJETA
// ============================================
exports.registrarTarjeta = async (req, res) => {
    try {
        const { partidoId } = req.params;
        const { jugador_id, equipo_id, tipo, minuto } = req.body;
        const arbitroId = req.usuario.id;

        const partido = await Partido.findByPk(partidoId);
        if (!partido) {
            return res.status(404).json({ msg: 'Partido no encontrado' });
        }

        if (partido.arbitro_id !== arbitroId) {
            return res.status(403).json({ msg: 'No eres el árbitro asignado' });
        }

        if (partido.acta_cerrada) {
            return res.status(400).json({ msg: 'El acta ya está cerrada' });
        }

        if (!['amarilla', 'roja'].includes(tipo)) {
            return res.status(400).json({ msg: 'Tipo inválido (amarilla o roja)' });
        }

        const tarjeta = await Tarjeta.create({
            partido_id: partidoId,
            jugador_id,
            equipo_id,
            tipo,
            minuto
        });

        console.log(`🟨/🟥 Tarjeta ${tipo} registrada en partido ${partidoId}`);

        res.json({ msg: 'Tarjeta registrada', tarjeta });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error registrando tarjeta' });
    }
};

// ============================================
// ELIMINAR TARJETA
// ============================================
exports.eliminarTarjeta = async (req, res) => {
    try {
        const { id } = req.params;

        const tarjeta = await Tarjeta.findByPk(id);
        if (!tarjeta) {
            return res.status(404).json({ msg: 'Tarjeta no encontrada' });
        }

        const partido = await Partido.findByPk(tarjeta.partido_id);
        if (partido.arbitro_id !== req.usuario.id) {
            return res.status(403).json({ msg: 'No autorizado' });
        }

        if (partido.acta_cerrada) {
            return res.status(400).json({ msg: 'El acta ya está cerrada' });
        }

        await tarjeta.destroy();

        res.json({ msg: 'Tarjeta eliminada' });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error eliminando tarjeta' });
    }
};

// ============================================
// CERRAR ACTA
// ============================================
exports.cerrarActa = async (req, res) => {
    try {
        const { partidoId } = req.params;
        const { observaciones } = req.body;
        const arbitroId = req.usuario.id;

        const partido = await Partido.findByPk(partidoId);
        if (!partido) {
            return res.status(404).json({ msg: 'Partido no encontrado' });
        }

        if (partido.arbitro_id !== arbitroId) {
            return res.status(403).json({ msg: 'No eres el árbitro asignado' });
        }

        if (partido.acta_cerrada) {
            return res.status(400).json({ msg: 'El acta ya está cerrada' });
        }

        // Cerrar partido
        await partido.update({
            estado: 'finalizado',
            acta_cerrada: true,
            hora_fin_real: new Date(),
            observaciones: observaciones || null
        });

        // Crear registro de acta
        await Acta.create({
            partido_id: partidoId,
            arbitro_id: arbitroId,
            observaciones: observaciones || null,
            cerrada: true
        });

        // Actualizar posiciones y goleadores
        await actualizarTablaPosiciones(partidoId);

        console.log(`✅ Acta cerrada: partido ${partidoId}`);

        res.json({
            msg: 'Acta cerrada correctamente',
            partido
        });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error cerrando acta' });
    }
};