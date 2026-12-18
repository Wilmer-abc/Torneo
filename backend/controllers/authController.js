// controllers/authController.js
const bcrypt = require('bcryptjs'); // Puedes usar 'bcrypt' si ya lo tienes instalado
const { Op } = require('sequelize');
const Usuario = require('../models/Usuario');
const generarJWT = require('../utils/generarJWT');
const { generarCodigoAcceso } = require('../utils/generarCodigo');
const { OAuth2Client } = require('google-auth-library');
const { canjearCodigo } = require('./usuariosController');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// ============================================================================
// 1. LOGIN TRADICIONAL (acepta email O usuario)
// ============================================================================
exports.login = async (req, res) => {
  try {
    const { usuario, email, password } = req.body;
    const identificador = usuario || email;

    if (!identificador || !password) {
      return res.status(400).json({ msg: 'Usuario/email y contraseña son obligatorios' });
    }

    // Busca por email o por usuario
    const user = await Usuario.findOne({
      where: {
        [Op.or]: [
          { email: identificador },
          { usuario: identificador }
        ]
      }
    });

    if (!user || !user.password) {
      return res.status(400).json({ msg: 'Credenciales incorrectas' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ msg: 'Credenciales incorrectas' });
    }

    if (user.estado !== 'activo') {
      return res.status(403).json({ msg: 'Tu cuenta está pendiente de aprobación o inactiva.' });
    }

    const token = generarJWT(user);

    res.json({
      token,
      usuario: {
        id: user.id,
        nombre: user.nombre,
        usuario: user.usuario,
        email: user.email,
        rol: user.rol
      }
    });
  } catch (error) {
    console.error('❌ Error en login:', error);
    res.status(500).json({ msg: 'Error en el servidor' });
  }
};

// ============================================================================
// 2. REGISTRO PÚBLICO (Con lógica de Primer Usuario = SUPER_ADMIN)
// ============================================================================
exports.registroPublico = async (req, res) => {
    try {
        const { nombre, email, usuario, password } = req.body;

        if (!nombre || !email || !usuario || !password) {
            return res.status(400).json({ msg: 'Todos los campos son obligatorios' });
        }

        const existe = await Usuario.findOne({
            where: { [Op.or]: [{ email }, { usuario }] }
        });

        if (existe) {
            return res.status(400).json({ msg: 'El email o nombre de usuario ya está en uso' });
        }

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        const totalUsuarios = await Usuario.count();
        const esPrimerUsuario = totalUsuarios === 0;

        const nuevoUsuario = await Usuario.create({
            nombre,
            usuario,
            email,
            password: passwordHash,
            rol: esPrimerUsuario ? 'SUPER_ADMIN' : 'PENDIENTE',
            estado: esPrimerUsuario ? 'activo' : 'pendiente'
        });

        if (!esPrimerUsuario) {
            return res.status(201).json({
                requiereAprobacion: true,
                msg: 'Cuenta creada exitosamente. Espera la aprobación del administrador.'
            });
        }

        const token = generarJWT(nuevoUsuario);

        res.status(201).json({
            token,
            usuario: {
                id: nuevoUsuario.id,
                nombre: nuevoUsuario.nombre,
                rol: nuevoUsuario.rol,
                email: nuevoUsuario.email
            }
        });
    } catch (error) {
        console.error('❌ Error en registroPublico:', error);
        res.status(500).json({ msg: 'Error al crear la cuenta' });
    }
};

// ============================================================================
// 3. REGISTRAR USUARIO (ADMIN crea árbitros/usuarios con código)
// ============================================================================
exports.registrar = async (req, res) => {
    try {
        const { nombre, email, rol } = req.body;

        if (!nombre || !email || !rol) {
            return res.status(400).json({ msg: 'Faltan campos obligatorios' });
        }

        const existe = await Usuario.findOne({ where: { email } });
        if (existe) {
            return res.status(400).json({ msg: 'Ya existe un usuario con ese email' });
        }

        const codigoAcceso = generarCodigoAcceso(rol);

        const nuevoUsuario = await Usuario.create({
            nombre,
            email,
            usuario: email.split('@')[0],
            password: null, // Sin contraseña, solo accederá por Google + Código
            rol,
            estado: 'pendiente',
            codigoAcceso,
            codigoUsado: false
        });

        // TODO: Implementar envío de email (recomendado)
        // await enviarCodigoPorEmail(email, codigoAcceso);

        res.json({
            msg: 'Usuario creado exitosamente.',
            usuario: {
                id: nuevoUsuario.id,
                nombre: nuevoUsuario.nombre,
                email: nuevoUsuario.email,
                rol: nuevoUsuario.rol
            },
            // ⚠️ NOTA: En producción, no devuelvas el código aquí. Envíalo por email.
            // Se deja temporalmente para facilitar pruebas en desarrollo.
            codigoAcceso 
        });
    } catch (error) {
        console.error('❌ Error creando usuario:', error);
        res.status(500).json({ msg: 'Error creando usuario' });
    }
};

// ============================================================================
// 4. LOGIN CON GOOGLE (Alineado con flujo de códigos y primer usuario)
// ============================================================================
exports.loginWithGoogle = async (req, res) => {
    try {
        const { idToken } = req.body;
        if (!idToken) return res.status(400).json({ msg: 'Falta el idToken de Google' });

        const ticket = await googleClient.verifyIdToken({
            idToken,
            audience: process.env.GOOGLE_CLIENT_ID
        });
        
        const payload = ticket.getPayload();
        const { sub: googleId, email, name } = payload;

        // 1. Buscar por googleId
        let user = await Usuario.findOne({ where: { googleId } });
        
        // 2. Si no existe, buscar por email (ej: árbitro pre-creado por ADMIN)
        if (!user) {
            user = await Usuario.findOne({ where: { email } });
            if (user) {
                await user.update({ googleId }); // Vincular cuenta de Google
            }
        }

        // 3. Si definitivamente no existe, crear cuenta pública
        if (!user) {
            const totalUsuarios = await Usuario.count();
            const esPrimerUsuario = totalUsuarios === 0;

            user = await Usuario.create({
                nombre: name || email.split('@')[0],
                usuario: email.split('@')[0] + '_' + googleId.substring(0, 6),
                email,
                googleId,
                password: null,
                rol: esPrimerUsuario ? 'SUPER_ADMIN' : 'PENDIENTE',
                estado: esPrimerUsuario ? 'activo' : 'pendiente'
            });

            if (!esPrimerUsuario) {
                return res.status(201).json({
                    requiereAprobacion: true,
                    msg: 'Cuenta creada. Espera la aprobación del administrador.'
                });
            }
        }

        // 4. Validar estado de la cuenta
        if (user.estado === 'pendiente') {
            // 🎯 Flujo específico para árbitros que aún no canjean su código
            if (user.rol !== 'ARBITRO' && user.rol !== 'ENCARGADO')
            return res.status(400).json({ msg: 'Cuenta no válida para este flujo' });
        }

        if (user.estado !== 'activo') {
            return res.status(403).json({ msg: 'Tu cuenta no está activa.' });
        }

        // 5. Login exitoso
        const token = generarJWT(user);

        res.json({
            token,
            usuario: {
                id: user.id,
                nombre: user.nombre,
                usuario: user.usuario,
                email: user.email,
                rol: user.rol
            }
        });
    } catch (error) {
        console.error('❌ Error en loginWithGoogle:', error);
        res.status(401).json({ msg: 'Token de Google inválido o error en el servidor' });
    }
};

// ============================================================================
// 5. CANJEAR CÓDIGO (Unifica verificarCodigo y canjearCodigo)
// ============================================================================
// controllers/authController.js — reemplaza exports.canjearCodigo por esta
exports.canjearCodigo = async (req, res) => {
  try {
    const { idToken, codigo, email } = req.body;

    // 1. Resolver email (preferimos idToken si viene)
    let userEmail = email;
    if (idToken) {
      const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID
      });
      userEmail = ticket.getPayload().email;
    }

    if (!userEmail || !codigo)
      return res.status(400).json({ msg: 'Email (o idToken) y código son obligatorios' });

    const user = await Usuario.findOne({ where: { email: userEmail } });
    if (!user) return res.status(404).json({ msg: 'Usuario no encontrado' });

    if (user.codigoUsado)
      return res.status(400).json({ msg: 'Código ya utilizado' });

    if (user.codigoAcceso !== codigo.trim().toUpperCase())
      return res.status(401).json({ msg: 'Código incorrecto' });

    if (user.codigoExpira && new Date() > new Date(user.codigoExpira))
      return res.status(401).json({ msg: 'Código expirado' });

    // 2. Activar y marcar código usado
    await user.update({
      codigoUsado: true,
      codigoAcceso: null,
      estado: 'activo'
    });

    // 3. Si vino con Google → login directo (no necesita contraseña)
    if (idToken && user.googleId) {
      const token = generarJWT(user);
      return res.json({
        token,
        usuario: { id: user.id, nombre: user.nombre, email: user.email, rol: user.rol },
        msg: `¡Bienvenido ${user.nombre}!`
      });
    }

    // 4. Si vino con email+código → token temporal para setear contraseña
    const jwt = require('jsonwebtoken');
    const tokenSetPassword = jwt.sign(
      { id: user.id, purpose: 'set-password' },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    res.json({
      tokenSetPassword,
      usuario: { id: user.id, nombre: user.nombre, email: user.email, rol: user.rol },
      msg: 'Código válido. Establece tu contraseña.'
    });
  } catch (error) {
    console.error('❌ Error en canjearCodigo:', error);
    res.status(500).json({ msg: 'Error verificando o canjeando el código' });
  }
};