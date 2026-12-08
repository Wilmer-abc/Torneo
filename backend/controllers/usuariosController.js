// controllers/usuariosController.js
const Usuario = require('../models/Usuario');

// GET /api/usuarios - Listar todos (solo SUPER_ADMIN y ADMIN)
exports.listarUsuarios = async (req, res) => {
    try {
        const { rol } = req.usuario;

        if (rol !== 'SUPER_ADMIN' && rol !== 'ADMIN') {
            return res.status(403).json({ msg: 'No autorizado' });
        }

        const usuarios = await Usuario.findAll({
            attributes: ['id', 'nombre', 'usuario', 'email', 'rol', 'estado', 'googleId'],
            order: [['id', 'DESC']]
        });

        res.json(usuarios);
    } catch (error) {
        console.error('❌ Error listando usuarios:', error);
        res.status(500).json({ msg: 'Error listando usuarios' });
    }
};

// GET /api/usuarios/pendientes - Solo pendientes
// controllers/usuariosController.js
exports.listarPendientes = async (req, res) => {
    try {
        const { rol } = req.usuario;

        if (rol !== 'SUPER_ADMIN' && rol !== 'ADMIN') {
            return res.status(403).json({ msg: 'No autorizado' });
        }

        const pendientes = await Usuario.findAll({
            where: { estado: 'pendiente' },
            attributes: ['id', 'nombre', 'usuario', 'email', 'rol', 'estado'],
            order: [['id', 'DESC']]
        });

        res.json(pendientes);
    } catch (error) {
        console.error('❌ Error listando pendientes:', error);
        res.status(500).json({ msg: 'Error listando pendientes' });
    }
};

// PATCH /api/usuarios/:id/aprobar - Aprobar usuario
exports.aprobarUsuario = async (req, res) => {
    try {
        const { id } = req.params;
        const { rol } = req.body;
        const { rol: rolSolicitante } = req.usuario;

        // Solo SUPER_ADMIN puede aprobar ADMINs
        if (rol === 'ADMIN' && rolSolicitante !== 'SUPER_ADMIN') {
            return res.status(403).json({ msg: 'Solo el SUPER_ADMIN puede crear administradores' });
        }

        if (!['ADMIN', 'ARBITRO', 'SUPER_ADMIN'].includes(rol)) {
            return res.status(400).json({ msg: 'Rol inválido' });
        }

        const usuario = await Usuario.findByPk(id);
        if (!usuario) {
            return res.status(404).json({ msg: 'Usuario no existe' });
        }

        await usuario.update({
            rol,
            estado: 'activo'
        });

        console.log(`✅ Usuario aprobado: ${usuario.email} con rol ${rol}`);

        res.json({
            msg: 'Usuario aprobado',
            usuario: {
                id: usuario.id,
                nombre: usuario.nombre,
                email: usuario.email,
                rol: usuario.rol,
                estado: usuario.estado
            }
        });
    } catch (error) {
        console.error('❌ Error aprobando usuario:', error);
        res.status(500).json({ msg: 'Error aprobando usuario' });
    }
};

// PATCH /api/usuarios/:id/rechazar - Rechazar (elimina o inactiva)
exports.rechazarUsuario = async (req, res) => {
    try {
        const { id } = req.params;
        const { rol } = req.usuario;

        if (rol !== 'SUPER_ADMIN' && rol !== 'ADMIN') {
            return res.status(403).json({ msg: 'No autorizado' });
        }

        const usuario = await Usuario.findByPk(id);
        if (!usuario) {
            return res.status(404).json({ msg: 'Usuario no existe' });
        }

        // No puede rechazarse a sí mismo
        if (usuario.id === req.usuario.id) {
            return res.status(400).json({ msg: 'No puedes rechazarte a ti mismo' });
        }

        await usuario.update({ estado: 'rechazado' });

        res.json({ msg: 'Usuario rechazado' });
    } catch (error) {
        console.error('❌ Error rechazando usuario:', error);
        res.status(500).json({ msg: 'Error rechazando usuario' });
    }
};

// PATCH /api/usuarios/:id/cambiar-rol
exports.cambiarRol = async (req, res) => {
    try {
        const { id } = req.params;
        const { nuevoRol } = req.body;
        const { rol: rolSolicitante } = req.usuario;

        if (rolSolicitante !== 'SUPER_ADMIN') {
            return res.status(403).json({ msg: 'Solo el SUPER_ADMIN puede cambiar roles' });
        }

        if (!['ADMIN', 'ARBITRO', 'SUPER_ADMIN'].includes(nuevoRol)) {
            return res.status(400).json({ msg: 'Rol inválido' });
        }

        const usuario = await Usuario.findByPk(id);
        if (!usuario) {
            return res.status(404).json({ msg: 'Usuario no existe' });
        }

        await usuario.update({ rol: nuevoRol });

        res.json({ msg: 'Rol actualizado', usuario });
    } catch (error) {
        console.error('❌ Error cambiando rol:', error);
        res.status(500).json({ msg: 'Error cambiando rol' });
    }
};

// DELETE /api/usuarios/:id
exports.eliminarUsuario = async (req, res) => {
    try {
        const { id } = req.params;
        const { rol, id: userId } = req.usuario;

        if (rol !== 'SUPER_ADMIN') {
            return res.status(403).json({ msg: 'Solo el SUPER_ADMIN puede eliminar usuarios' });
        }

        if (parseInt(id) === userId) {
            return res.status(400).json({ msg: 'No puedes eliminarte a ti mismo' });
        }

        const usuario = await Usuario.findByPk(id);
        if (!usuario) {
            return res.status(404).json({ msg: 'Usuario no existe' });
        }

        await usuario.destroy();

        res.json({ msg: 'Usuario eliminado' });
    } catch (error) {
        console.error('❌ Error eliminando usuario:', error);
        res.status(500).json({ msg: 'Error eliminando usuario' });
    }
};