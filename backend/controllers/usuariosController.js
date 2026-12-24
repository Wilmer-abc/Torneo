// controllers/usuariosController.js
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');
const { Op } = require('sequelize');

// ============================================================
// LISTAR USUARIOS (SUPER_ADMIN: todos | ADMIN: solo su tenant)
// ============================================================
exports.listarUsuarios = async (req, res) => {
  try {
    const { rol, id: userId, adminId } = req.usuario;
    if (!['SUPER_ADMIN', 'ADMIN', 'ENCARGADO'].includes(rol))
      return res.status(403).json({ msg: 'No autorizado' });

    let where;
    if (rol === 'SUPER_ADMIN') {
      // SUPER_ADMIN solo ve dueños de torneo (ADMIN) y otros SUPER_ADMIN
      where = { rol: ['ADMIN', 'SUPER_ADMIN'] };
    } else if (rol === 'ADMIN') {
      where = { adminId: userId, rol: ['ARBITRO', 'ENCARGADO'] };
    } else {
      where = { adminId, rol: ['ARBITRO', 'ENCARGADO'] };
    }

    const usuarios = await Usuario.findAll({
      where,
      attributes: ['id', 'nombre', 'usuario', 'email', 'rol', 'estado', 'googleId', 'adminId'],
      order: [['id', 'DESC']]
    });
    res.json(usuarios);
  } catch (error) {
    console.error('❌ Error listando usuarios:', error);
    res.status(500).json({ msg: 'Error listando usuarios' });
  }
};

// ============================================================
// LISTAR PENDIENTES (mismo scoping)
// ============================================================
exports.listarPendientes = async (req, res) => {
  try {
    const { rol, id: userId } = req.usuario;
    if (!['SUPER_ADMIN', 'ADMIN'].includes(rol))
      return res.status(403).json({ msg: 'No autorizado' });

    const where = { estado: 'pendiente' };
    if (rol === 'ADMIN') where.adminId = userId;

    const pendientes = await Usuario.findAll({
      where,
      attributes: ['id', 'nombre', 'usuario', 'email', 'rol', 'estado', 'adminId'],
      order: [['id', 'DESC']]
    });
    res.json(pendientes);
  } catch (error) {
    console.error('❌ Error listando pendientes:', error);
    res.status(500).json({ msg: 'Error listando pendientes' });
  }
};

// ============================================================
// CREAR ÁRBITRO (solo ADMIN) → genera código de acceso
// ============================================================
exports.crearArbitro = async (req, res) => {
  try {
    const { rol, id: adminId } = req.usuario;
    if (rol !== 'ADMIN')
      return res.status(403).json({ msg: 'Solo un ADMIN puede invitar árbitros' });

    const { nombre, email } = req.body;
    if (!nombre || !email)
      return res.status(400).json({ msg: 'Nombre y email son obligatorios' });

    const existe = await Usuario.findOne({ where: { email } });
    if (existe)
      return res.status(400).json({ msg: 'Ese email ya está registrado' });

    // Código XXXX-XXXX
    const raw = crypto.randomBytes(4).toString('hex').toUpperCase();
    const codigo = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;

    const arbitro = await Usuario.create({
      nombre,
      email,
      usuario: null,           // el árbitro aún no tiene username
      rol: 'ARBITRO',
      estado: 'pendiente',
      adminId,
      codigoAcceso: codigo,
      codigoUsado: false,
      codigoExpira: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 días
      codigoIntentos: 0,
      password: null
    });

    // TODO: enviar email con nodemailer
    // await enviarEmailCodigo(email, nombre, codigo);

    res.status(201).json({
      msg: 'Árbitro creado. Comparte el código de acceso.',
      arbitro: {
        id: arbitro.id,
        nombre: arbitro.nombre,
        email: arbitro.email,
        codigoAcceso: codigo,
        expira: arbitro.codigoExpira
      }
    });
  } catch (error) {
    console.error('❌ Error creando árbitro:', error);
    res.status(500).json({ msg: 'Error creando árbitro' });
  }
};

// ============================================================
// CANJEAR CÓDIGO (público, sin JWT) → devuelve token temporal
// ============================================================
exports.canjearCodigo = async (req, res) => {
  try {
    const { email, codigo } = req.body;
    if (!email || !codigo)
      return res.status(400).json({ msg: 'Email y código obligatorios' });

    const usuario = await Usuario.findOne({ where: { email } });
    if (!usuario)
      return res.status(400).json({ msg: 'Email o código inválidos' });

    // Bloqueo por intentos
    if (usuario.codigoIntentos >= 5)
      return res.status(429).json({ msg: 'Demasiados intentos. Contacta al coordinador.' });

    const codigoOk = usuario.codigoAcceso === codigo.toUpperCase();
    if (!codigoOk) {
      await usuario.increment('codigoIntentos');
      return res.status(400).json({ msg: 'Email o código inválidos' });
    }

    if (usuario.codigoUsado)
      return res.status(400).json({ msg: 'Código ya utilizado' });

    if (usuario.codigoExpira && new Date() > new Date(usuario.codigoExpira))
      return res.status(400).json({ msg: 'Código expirado. Pide uno nuevo.' });

    if (usuario.rol !== 'ARBITRO' || !usuario.adminId)
      return res.status(400).json({ msg: 'Cuenta no válida para este flujo' });

    // Marcar código como usado y activar cuenta
    await usuario.update({
      codigoUsado: true,
      estado: 'activo',
      codigoIntentos: 0
    });

    // Token temporal para setear contraseña (15 min)
    const tokenSetPassword = jwt.sign(
      { id: usuario.id, purpose: 'set-password' },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    res.json({
      msg: 'Código válido. Ahora establece tu contraseña.',
      tokenSetPassword,
      usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email }
    });
  } catch (error) {
    console.error('❌ Error canjeando código:', error);
    res.status(500).json({ msg: 'Error canjeando código' });
  }
};

// ============================================================
// SETEAR CONTRASEÑA INICIAL (JWT temporal purpose=set-password)
// ============================================================
exports.setPasswordInicial = async (req, res) => {
  try {
    if (req.usuario?.purpose !== 'set-password')
      return res.status(403).json({ msg: 'Token no válido para esta operación' });

    const { password } = req.body;
    if (!password || password.length < 6)
      return res.status(400).json({ msg: 'Contraseña inválida (mínimo 6)' });

    const usuario = await Usuario.findByPk(req.usuario.id);
    if (!usuario) return res.status(404).json({ msg: 'Usuario no existe' });

    const hash = await bcrypt.hash(password, 10);
    await usuario.update({ password: hash });

    res.json({ msg: 'Contraseña establecida. Ya puedes iniciar sesión.' });
  } catch (error) {
    console.error('❌ Error seteando contraseña:', error);
    res.status(500).json({ msg: 'Error seteando contraseña' });
  }
};

// ============================================================
// APROBAR USUARIO (solo SUPER_ADMIN aprueba ADMINs;
// ADMIN aprueba ARBITROs y los vincula a su tenant)
// ============================================================
exports.aprobarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const { rol } = req.body;
    const { rol: rolSolicitante, id: solicitanteId } = req.usuario;

    if (!['ADMIN', 'ARBITRO', 'SUPER_ADMIN'].includes(rol))
      return res.status(400).json({ msg: 'Rol inválido' });

    // Solo SUPER_ADMIN puede aprobar ADMIN o SUPER_ADMIN
    if (['ADMIN', 'SUPER_ADMIN'].includes(rol) && rolSolicitante !== 'SUPER_ADMIN')
      return res.status(403).json({ msg: 'Solo el SUPER_ADMIN puede crear administradores' });

    const usuario = await Usuario.findByPk(id);
    if (!usuario) return res.status(404).json({ msg: 'Usuario no existe' });

    // Si un ADMIN aprueba un ARBITRO, queda vinculado a él
    const adminId = rol === 'ARBITRO' && rolSolicitante === 'ADMIN'
      ? solicitanteId
      : usuario.adminId;

    await usuario.update({ rol, estado: 'activo', adminId });

    console.log(`✅ Usuario aprobado: ${usuario.email} como ${rol}`);

    res.json({
      msg: 'Usuario aprobado',
      usuario: {
        id: usuario.id, nombre: usuario.nombre, email: usuario.email,
        rol: usuario.rol, estado: usuario.estado, adminId: usuario.adminId
      }
    });
  } catch (error) {
    console.error('❌ Error aprobando usuario:', error);
    res.status(500).json({ msg: 'Error aprobando usuario' });
  }
};

// ============================================================
// RECHAZAR USUARIO
// ============================================================
exports.rechazarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const { rol, id: solicitanteId } = req.usuario;

    if (!['SUPER_ADMIN', 'ADMIN'].includes(rol))
      return res.status(403).json({ msg: 'No autorizado' });

    const usuario = await Usuario.findByPk(id);
    if (!usuario) return res.status(404).json({ msg: 'Usuario no existe' });

    if (usuario.id === solicitanteId)
      return res.status(400).json({ msg: 'No puedes rechazarte a ti mismo' });

    // Un ADMIN solo puede rechazar usuarios de su tenant
    if (rol === 'ADMIN' && usuario.adminId !== solicitanteId)
      return res.status(403).json({ msg: 'No autorizado sobre este usuario' });

    await usuario.update({ estado: 'rechazado' });
    res.json({ msg: 'Usuario rechazado' });
  } catch (error) {
    console.error('❌ Error rechazando usuario:', error);
    res.status(500).json({ msg: 'Error rechazando usuario' });
  }
};

// ============================================================
// CAMBIAR ROL (solo SUPER_ADMIN)
// ============================================================
exports.cambiarRol = async (req, res) => {
  try {
    const { id } = req.params;
    const { nuevoRol } = req.body;
    const { rol: rolSolicitante } = req.usuario;

    if (rolSolicitante !== 'SUPER_ADMIN')
      return res.status(403).json({ msg: 'Solo el SUPER_ADMIN puede cambiar roles' });

    if (!['ADMIN', 'ARBITRO', 'SUPER_ADMIN'].includes(nuevoRol))
      return res.status(400).json({ msg: 'Rol inválido' });

    const usuario = await Usuario.findByPk(id);
    if (!usuario) return res.status(404).json({ msg: 'Usuario no existe' });

    await usuario.update({ rol: nuevoRol });
    res.json({ msg: 'Rol actualizado', usuario });
  } catch (error) {
    console.error('❌ Error cambiando rol:', error);
    res.status(500).json({ msg: 'Error cambiando rol' });
  }
};

// ============================================================
// DESVINCULAR ÁRBITRO (ADMIN sobre su tenant)
// ============================================================
exports.desvincularArbitro = async (req, res) => {
  try {
    const { rol, id: adminId } = req.usuario;
    if (rol !== 'ADMIN')
      return res.status(403).json({ msg: 'Solo ADMIN puede desvincular árbitros' });

    const u = await Usuario.findOne({
      where: { id: req.params.id, adminId, rol: 'ARBITRO' }
    });
    if (!u) return res.status(404).json({ msg: 'Árbitro no encontrado en tu organización' });

    await u.update({ adminId: null, estado: 'inactivo' });
    res.json({ msg: 'Árbitro desvinculado' });
  } catch (error) {
    console.error('❌ Error desvinculando árbitro:', error);
    res.status(500).json({ msg: 'Error desvinculando árbitro' });
  }
};

// ============================================================
// ELIMINAR USUARIO (solo SUPER_ADMIN)
// ============================================================
exports.eliminarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const { rol, id: userId } = req.usuario;

    if (rol !== 'SUPER_ADMIN')
      return res.status(403).json({ msg: 'Solo el SUPER_ADMIN puede eliminar usuarios' });

    if (parseInt(id) === userId)
      return res.status(400).json({ msg: 'No puedes eliminarte a ti mismo' });

    const usuario = await Usuario.findByPk(id);
    if (!usuario) return res.status(404).json({ msg: 'Usuario no existe' });

    await usuario.destroy();
    res.json({ msg: 'Usuario eliminado' });
  } catch (error) {
    console.error('❌ Error eliminando usuario:', error);
    res.status(500).json({ msg: 'Error eliminando usuario' });
  }
};

// ============================================================
// CREAR USUARIO DEL TENANT (ADMIN/ENCARGADO → ARBITRO o ENCARGADO)
// ============================================================
exports.crearUsuarioTenant = async (req, res) => {
  try {
    const { rol: rolSolicitante, id: solicitanteId, adminId: solicitanteAdminId } = req.usuario;

    if (!['ADMIN', 'ENCARGADO'].includes(rolSolicitante))
      return res.status(403).json({ msg: 'No autorizado' });

    const { nombre, email, rol } = req.body;
    let { usuario } = req.body;

    if (!nombre || !email || !rol)
      return res.status(400).json({ msg: 'Nombre, email y rol son obligatorios' });

    if (!['ARBITRO', 'ENCARGADO'].includes(rol))
      return res.status(400).json({ msg: 'Rol inválido. Solo ARBITRO o ENCARGADO' });

    if (rol === 'ENCARGADO' && rolSolicitante !== 'ADMIN')
      return res.status(403).json({ msg: 'Solo el ADMIN puede crear encargados' });

    const existeEmail = await Usuario.findOne({ where: { email } });
    if (existeEmail) return res.status(400).json({ msg: 'Ese email ya está registrado' });

    // Si el ADMIN no mandó usuario, lo generamos automático
    if (!usuario || !usuario.trim()) {
      usuario = email.split('@')[0] + '_' + Date.now().toString().slice(-4);
    } else {
      usuario = usuario.trim().toLowerCase();

      // Validación básica: sin espacios, mínimo 3, solo letras/números/._-
      if (!/^[a-z0-9._-]{3,}$/.test(usuario))
        return res.status(400).json({
          msg: 'El usuario solo puede tener letras minúsculas, números, ".", "_" o "-" (mínimo 3)'
        });

      const existeUsuario = await Usuario.findOne({ where: { usuario } });
      if (existeUsuario) return res.status(400).json({ msg: 'Ese nombre de usuario ya está en uso' });
    }

    const adminId = rolSolicitante === 'ADMIN' ? solicitanteId : solicitanteAdminId;

    const raw = crypto.randomBytes(4).toString('hex').toUpperCase();
    const codigo = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;

    const nuevo = await Usuario.create({
      nombre,
      email,
      usuario,                 // 👈 ahora puede venir del ADMIN o generarse
      rol,
      estado: 'pendiente',
      adminId,
      codigoAcceso: codigo,
      codigoUsado: false,
      codigoExpira: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      codigoIntentos: 0,
      password: null
    });

    res.status(201).json({
      msg: `${rol} creado. Comparte el usuario y el código de acceso.`,
      usuario: {
        id: nuevo.id,
        nombre: nuevo.nombre,
        email: nuevo.email,
        usuario: nuevo.usuario,
        rol: nuevo.rol,
        codigoAcceso: codigo,
        expira: nuevo.codigoExpira
      }
    });
  } catch (error) {
    console.error('❌ Error creando usuario del tenant:', error);
    res.status(500).json({ msg: 'Error creando usuario' });
  }
};

// ============================================================
// LISTAR EQUIPO DE UN ADMIN (SUPER_ADMIN o el propio ADMIN)
// ============================================================
exports.listarEquipoDeAdmin = async (req, res) => {
  try {
    const { rol, id: solicitanteId } = req.usuario;
    const adminId = parseInt(req.params.id);

    if (!['SUPER_ADMIN', 'ADMIN'].includes(rol))
      return res.status(403).json({ msg: 'No autorizado' });

    // Un ADMIN solo puede ver su propio equipo
    if (rol === 'ADMIN' && adminId !== solicitanteId)
      return res.status(403).json({ msg: 'No autorizado sobre este equipo' });

    const admin = await Usuario.findByPk(adminId, {
      attributes: ['id', 'nombre', 'email', 'rol', 'estado']
    });
    if (!admin || !['ADMIN', 'SUPER_ADMIN'].includes(admin.rol))
      return res.status(404).json({ msg: 'Administrador no encontrado' });

    const equipo = await Usuario.findAll({
      where: { adminId, rol: ['ARBITRO', 'ENCARGADO'] },
      attributes: ['id', 'nombre', 'email', 'rol', 'estado', 'createdAt'],
      order: [['id', 'DESC']]
    });

    res.json({ admin, equipo });
  } catch (error) {
    console.error('❌ Error listando equipo del admin:', error);
    res.status(500).json({ msg: 'Error listando equipo' });
  }
};