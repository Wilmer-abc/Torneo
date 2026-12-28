// reservacionesController.js
const { Op, fn, col, literal } = require('sequelize');
const Reservacion = require('../models/Reservacion');
const Usuario = require('../models/Usuario');

// ============================================
// HELPERS
// ============================================
const DIAS_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

function getDiaSemana(fechaStr) {
    const fecha = new Date(fechaStr + 'T12:00:00');   // mediodía para evitar problemas de zona horaria
    return DIAS_SEMANA[fecha.getDay()];
}

// Convertir "HH:MM:SS" a minutos totales
function horaAMinutos(hora) {
    const [h, m] = hora.split(':').map(Number);
    return h * 60 + m;
}

// ============================================
// LISTAR RESERVAS POR RANGO DE FECHAS
// ============================================
exports.listar = async (req, res) => {
  try {
    const { desde, hasta, estado } = req.query;
    const { rol, id: userId, adminId: userAdminId } = req.usuario;

    if (!desde || !hasta)
      return res.status(400).json({ msg: 'Se requieren los parámetros desde y hasta' });

    const where = { fecha: { [Op.between]: [desde, hasta] } };
    if (estado) where.estado = estado;

    // Aislamiento por ADMIN
    if (rol === 'ADMIN') where.adminId = userId;
    else if (rol === 'ENCARGADO') where.adminId = userAdminId;
    // SUPER_ADMIN: ve todo (sin filtro)

    const reservas = await Reservacion.findAll({
      where,
      include: [{ model: Usuario, as: 'creador', attributes: ['id', 'nombre'], required: false }],
      order: [['fecha', 'ASC'], ['hora_inicio', 'ASC']]
    });

    const reservasConDia = reservas.map(r => ({
      ...r.toJSON(),
      dia_semana: getDiaSemana(r.fecha)
    }));

    res.json(reservasConDia);
  } catch (error) {
    console.error('❌ Error listando reservaciones:', error);
    res.status(500).json({ msg: 'Error listando reservaciones', error: error.message });
  }
};

// ============================================
// RESUMEN DE LA SEMANA (para dashboard)
// ============================================
exports.resumenSemana = async (req, res) => {
    try {
        const { desde, hasta } = req.query;
        const { rol, id: userId, adminId: userAdminId } = req.usuario;

        if (!desde || !hasta)
        return res.status(400).json({ msg: 'Se requieren desde y hasta' });

        const where = {
        fecha: { [Op.between]: [desde, hasta] },
        estado: 'confirmada'
        };
        if (rol === 'ADMIN') where.adminId = userId;
        else if (rol === 'ENCARGADO') where.adminId = userAdminId;

        const reservas = await Reservacion.findAll({ where, order: [['fecha', 'ASC'], ['hora_inicio', 'ASC']] });

        // Agrupar por fecha
        const porFecha = {};

        reservas.forEach(r => {
            const fecha = r.fecha;
            const minutos = horaAMinutos(r.hora_fin) - horaAMinutos(r.hora_inicio);
            const horas = minutos / 60;

            if (!porFecha[fecha]) {
                porFecha[fecha] = {
                    fecha,
                    dia: getDiaSemana(fecha),
                    reservas: 0,
                    horas: 0,
                    ingresos: 0
                };
            }

            porFecha[fecha].reservas += 1;
            porFecha[fecha].horas += horas;
            porFecha[fecha].ingresos += parseFloat(r.costo);
        });

        const porDia = Object.values(porFecha).sort((a, b) => a.fecha.localeCompare(b.fecha));

        const totales = porDia.reduce((acc, d) => ({
            total_reservas: acc.total_reservas + d.reservas,
            total_horas: acc.total_horas + d.horas,
            ingresos_totales: acc.ingresos_totales + d.ingresos
        }), { total_reservas: 0, total_horas: 0, ingresos_totales: 0 });

        res.json({
            ...totales,
            por_dia: porDia
        });
    } catch (error) {
        console.error('❌ Error resumen semana:', error);
        res.status(500).json({ msg: 'Error', error: error.message });
    }
};

// ============================================
// LISTAR RESERVAS DE UN DÍA ESPECÍFICO
// ============================================
exports.listarPorDia = async (req, res) => {
    try {
        const { fecha } = req.params;
        const { rol, id: userId, adminId: userAdminId } = req.usuario;

        const where = { fecha, estado: 'confirmada' };
        if (rol === 'ADMIN') where.adminId = userId;
        else if (rol === 'ENCARGADO') where.adminId = userAdminId;

        const reservas = await Reservacion.findAll({ where, order: [['hora_inicio', 'ASC']] });

        // Calcular totales del día
        const totales = reservas.reduce((acc, r) => {
            const minutos = horaAMinutos(r.hora_fin) - horaAMinutos(r.hora_inicio);
            return {
                reservas: acc.reservas + 1,
                horas: acc.horas + minutos / 60,
                ingresos: acc.ingresos + parseFloat(r.costo)
            };
        }, { reservas: 0, horas: 0, ingresos: 0 });

        res.json({
            fecha,
            dia_semana: getDiaSemana(fecha),
            ...totales,
            reservas: reservas.map(r => r.toJSON())
        });
    } catch (error) {
        console.error('❌ Error listando por día:', error);
        res.status(500).json({ msg: 'Error', error: error.message });
    }
};

// ============================================
// CREAR RESERVA
// ============================================
exports.crear = async (req, res) => {
    try {
        const { nombre, telefono, fecha, hora_inicio, hora_fin, costo } = req.body;

        // Validaciones básicas
        if (!nombre || !telefono || !fecha || !hora_inicio || !hora_fin) {
            return res.status(400).json({ msg: 'Faltan campos obligatorios' });
        }

        if (horaAMinutos(hora_fin) <= horaAMinutos(hora_inicio)) {
            return res.status(400).json({ msg: 'La hora fin debe ser mayor a la hora inicio' });
        }

        // Verificar que no exista una reserva en el mismo horario
        const conflicto = await Reservacion.findOne({
            where: {
                fecha,
                estado: 'confirmada',
                [Op.or]: [
                    // La nueva reserva empieza dentro de otra
                    { hora_inicio: { [Op.between]: [hora_inicio, hora_fin] } },
                    // La nueva reserva termina dentro de otra
                    { hora_fin: { [Op.between]: [hora_inicio, hora_fin] } },
                    // La nueva reserva contiene a otra
                    {
                        hora_inicio: { [Op.lte]: hora_inicio },
                        hora_fin: { [Op.gte]: hora_fin }
                    }
                ]
            }
        });

        if (conflicto) {
            return res.status(400).json({
                msg: `Ya hay una reserva de ${conflicto.hora_inicio} a ${conflicto.hora_fin} (${conflicto.nombre})`
            });
        }

        const reserva = await Reservacion.create({
        nombre,
        telefono,
        fecha,
        hora_inicio,
        hora_fin,
        costo: costo || 0,
        estado: 'confirmada',
        creadoPor: req.usuario.id,
        adminId: req.usuario.rol === 'ENCARGADO' ? req.usuario.adminId : req.usuario.id
        });

        console.log(`✅ Reserva creada: ${nombre} - ${fecha} ${hora_inicio}`);

        res.json({
            msg: 'Reserva creada',
            reserva: {
                ...reserva.toJSON(),
                dia_semana: getDiaSemana(reserva.fecha)
            }
        });
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ msg: 'Ya existe una reserva a esa hora' });
        }
        console.error('❌ Error creando reserva:', error);
        res.status(500).json({ msg: 'Error creando reserva', error: error.message });
    }
};

// ============================================
// CANCELAR RESERVA
// ============================================
exports.cancelar = async (req, res) => {
    try {
        const { id } = req.params;

        const reserva = await Reservacion.findByPk(id);
        if (!reserva) return res.status(404).json({ msg: 'Reserva no encontrada' });

        const { rol, id: userId, adminId: userAdminId } = req.usuario;
        const esDueno =
        rol === 'SUPER_ADMIN' ||
        (rol === 'ADMIN' && reserva.adminId === userId) ||
        (rol === 'ENCARGADO' && reserva.adminId === userAdminId);

        if (!esDueno) return res.status(403).json({ msg: 'No autorizado sobre esta reserva' });

        await reserva.update({ estado: 'cancelada' });

        console.log(`🗑️ Reserva cancelada: ID ${id}`);

        res.json({ msg: 'Reserva cancelada' });
    } catch (error) {
        console.error('❌ Error cancelando reserva:', error);
        res.status(500).json({ msg: 'Error cancelando reserva' });
    }
};

// ============================================
// REACTIVAR RESERVA (por si la cancelaron por error)
// ============================================
exports.reactivar = async (req, res) => {
    try {
        const { id } = req.params;

        const reserva = await Reservacion.findByPk(id);
        if (!reserva) return res.status(404).json({ msg: 'Reserva no encontrada' });

        const { rol, id: userId, adminId: userAdminId } = req.usuario;
        const esDueno =
        rol === 'SUPER_ADMIN' ||
        (rol === 'ADMIN' && reserva.adminId === userId) ||
        (rol === 'ENCARGADO' && reserva.adminId === userAdminId);

        if (!esDueno) return res.status(403).json({ msg: 'No autorizado sobre esta reserva' });

        // Verificar que no haya conflicto
        const conflicto = await Reservacion.findOne({
            where: {
                id: { [Op.ne]: id },
                fecha: reserva.fecha,
                estado: 'confirmada',
                [Op.or]: [
                    { hora_inicio: { [Op.between]: [reserva.hora_inicio, reserva.hora_fin] } },
                    { hora_fin: { [Op.between]: [reserva.hora_inicio, reserva.hora_fin] } }
                ]
            }
        });

        if (conflicto) {
            return res.status(400).json({ msg: 'Ya hay otra reserva en ese horario' });
        }

        await reserva.update({ estado: 'confirmada' });

        res.json({ msg: 'Reserva reactivada' });
    } catch (error) {
        console.error('❌ Error reactivando reserva:', error);
        res.status(500).json({ msg: 'Error reactivando reserva' });
    }
};

// ============================================
// ELIMINAR RESERVA (permanente)
// ============================================
exports.eliminar = async (req, res) => {
    try {
        const { id } = req.params;

        const reserva = await Reservacion.findByPk(id);
        if (!reserva) return res.status(404).json({ msg: 'Reserva no encontrada' });

        const { rol, id: userId, adminId: userAdminId } = req.usuario;
        const esDueno =
        rol === 'SUPER_ADMIN' ||
        (rol === 'ADMIN' && reserva.adminId === userId) ||
        (rol === 'ENCARGADO' && reserva.adminId === userAdminId);

        if (!esDueno) return res.status(403).json({ msg: 'No autorizado sobre esta reserva' });

        await reserva.destroy();

        res.json({ msg: 'Reserva eliminada permanentemente' });
    } catch (error) {
        console.error('❌ Error eliminando reserva:', error);
        res.status(500).json({ msg: 'Error eliminando reserva' });
    }
};

// ============================================
// REPORTES (por rango de fechas)
// ============================================
exports.reportes = async (req, res) => {
    try {
        const { desde, hasta } = req.query;
        const { rol, id: userId, adminId: userAdminId } = req.usuario;

        if (!desde || !hasta)
        return res.status(400).json({ msg: 'Se requieren desde y hasta' });

        const where = {
        fecha: { [Op.between]: [desde, hasta] },
        estado: 'confirmada'
        };
        if (rol === 'ADMIN') where.adminId = userId;
        else if (rol === 'ENCARGADO') where.adminId = userAdminId;

        const reservas = await Reservacion.findAll({ where });

        // Totales generales
        const totales = {
            reservas: reservas.length,
            horas: 0,
            ingresos: 0,
            promedio_por_reserva: 0
        };

        // Por día de la semana
        const porDiaSemana = {};
        // Por hora del día (hora_inicio)
        const porHora = {};

        reservas.forEach(r => {
            const minutos = horaAMinutos(r.hora_fin) - horaAMinutos(r.hora_inicio);
            const horas = minutos / 60;
            const costo = parseFloat(r.costo);

            totales.horas += horas;
            totales.ingresos += costo;

            // Por día de la semana
            const dia = getDiaSemana(r.fecha);
            if (!porDiaSemana[dia]) {
                porDiaSemana[dia] = { dia, reservas: 0, horas: 0, ingresos: 0 };
            }
            porDiaSemana[dia].reservas += 1;
            porDiaSemana[dia].horas += horas;
            porDiaSemana[dia].ingresos += costo;

            // Por hora
            const hora = r.hora_inicio.substring(0, 5);   // "HH:MM"
            if (!porHora[hora]) {
                porHora[hora] = { hora, reservas: 0 };
            }
            porHora[hora].reservas += 1;
        });

        if (totales.reservas > 0) {
            totales.promedio_por_reserva = totales.ingresos / totales.reservas;
        }

        // Ordenar días de la semana correctamente
        const ordenDias = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
        const porDiaSemanaOrdenado = ordenDias
            .filter(d => porDiaSemana[d])
            .map(d => porDiaSemana[d]);

        // Día más ocupado
        const diaMasOcupado = porDiaSemanaOrdenado.reduce(
            (max, d) => d.reservas > (max?.reservas || 0) ? d : max,
            null
        );

        // Hora más popular
        const horaMasPopular = Object.values(porHora).reduce(
            (max, h) => h.reservas > (max?.reservas || 0) ? h : max,
            null
        );

        res.json({
            periodo: { desde, hasta },
            totales,
            por_dia_semana: porDiaSemanaOrdenado,
            por_hora: Object.values(porHora).sort((a, b) => a.hora.localeCompare(b.hora)),
            dia_mas_ocupado: diaMasOcupado,
            hora_mas_popular: horaMasPopular
        });
    } catch (error) {
        console.error('❌ Error reportes:', error);
        res.status(500).json({ msg: 'Error generando reportes', error: error.message });
    }
};