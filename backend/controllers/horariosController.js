// horariosController.js
const HorarioDisponible = require('../models/HorarioDisponible');
const Torneo = require('../models/Torneo');

// ============================================
// LISTAR HORARIOS DE UN TORNEO
// ============================================
exports.listarPorTorneo = async (req, res) => {
    try {
        const { torneoId } = req.params;

        const horarios = await HorarioDisponible.findAll({
            where: { torneo_id: torneoId, activo: true },
            order: [['dia_semana', 'ASC'], ['hora', 'ASC']]
        });

        const torneo = await Torneo.findByPk(torneoId);
        if (!torneo) return res.status(404).json({ msg: 'Torneo no encontrado' });
        if (req.usuario.rol === 'ADMIN' && torneo.adminId !== req.usuario.id)
        return res.status(403).json({ msg: 'No autorizado' });

        res.json(horarios);
    } catch (error) {
        console.error('❌ Error listando horarios:', error);
        res.status(500).json({ msg: 'Error listando horarios' });
    }
};

// ============================================
// CREAR HORARIO
// ============================================
exports.crear = async (req, res) => {
    try {
        const { torneo_id, dia_semana, hora, cancha } = req.body;

        if (!torneo_id || !dia_semana || !hora) {
            return res.status(400).json({ msg: 'Faltan campos obligatorios' });
        }

        const torneo = await Torneo.findByPk(torneoId);
        if (!torneo) return res.status(404).json({ msg: 'Torneo no encontrado' });
        if (req.usuario.rol === 'ADMIN' && torneo.adminId !== req.usuario.id)
        return res.status(403).json({ msg: 'No autorizado' });

        if (!esDuenoTorneo(req, torneo)) {
            return res.status(403).json({ msg: 'No autorizado sobre este torneo' });
        }

        // Verificar duplicado
        const existe = await HorarioDisponible.findOne({
            where: {
                torneo_id,
                dia_semana,
                hora,
                cancha: cancha || 'Principal'
            }
        });

        if (existe) {
            return res.status(400).json({
                msg: `Ya existe un horario el ${dia_semana} a las ${hora} en ${cancha || 'Principal'}`
            });
        }

        const horario = await HorarioDisponible.create({
            torneo_id,
            dia_semana,
            hora,
            cancha: cancha || 'Principal',
            activo: true
        });

        console.log(`✅ Horario creado: ${dia_semana} ${hora}`);

        res.json({ msg: 'Horario creado', horario });
    } catch (error) {
        console.error('❌ Error creando horario:', error);
        res.status(500).json({ msg: 'Error creando horario' });
    }
};

// ============================================
// CREAR HORARIOS EN LOTE (bulk)
// ============================================
exports.crearLote = async (req, res) => {
    try {
        const { torneo_id, horarios } = req.body;

        // horarios = [{ dia_semana, hora, cancha }, ...]
        if (!torneo_id || !Array.isArray(horarios) || horarios.length === 0) {
            return res.status(400).json({ msg: 'Faltan datos' });
        }

        const torneo = await Torneo.findByPk(torneoId);
        if (!torneo) return res.status(404).json({ msg: 'Torneo no encontrado' });
        if (req.usuario.rol === 'ADMIN' && torneo.adminId !== req.usuario.id)
        return res.status(403).json({ msg: 'No autorizado' });

        const creados = [];
        const errores = [];

        for (const h of horarios) {
            try {
                const existe = await HorarioDisponible.findOne({
                    where: {
                        torneo_id,
                        dia_semana: h.dia_semana,
                        hora: h.hora,
                        cancha: h.cancha || 'Principal'
                    }
                });

                if (existe) {
                    errores.push(`${h.dia_semana} ${h.hora} (ya existe)`);
                    continue;
                }

                const nuevo = await HorarioDisponible.create({
                    torneo_id,
                    dia_semana: h.dia_semana,
                    hora: h.hora,
                    cancha: h.cancha || 'Principal',
                    activo: true
                });

                creados.push(nuevo);
            } catch (err) {
                errores.push(`${h.dia_semana} ${h.hora}: ${err.message}`);
            }
        }

        res.json({
            msg: `${creados.length} horarios creados`,
            creados,
            errores
        });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error creando horarios' });
    }
};

// ============================================
// ELIMINAR HORARIO
// ============================================
exports.eliminar = async (req, res) => {
    try {
        const { id } = req.params;

        const horario = await HorarioDisponible.findByPk(id);
        if (!horario) {
            return res.status(404).json({ msg: 'Horario no encontrado' });
        }

        await horario.destroy();

        res.json({ msg: 'Horario eliminado' });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ msg: 'Error eliminando horario' });
    }
};