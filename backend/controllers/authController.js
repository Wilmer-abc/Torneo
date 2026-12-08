// authController.js
const bcrypt = require('bcryptjs');
const Usuario = require('../models/Usuario');
const generarJWT = require('../utils/generarJWT');
const { OAuth2Client } = require('google-auth-library');
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const { generarCodigoAcceso } = require('../utils/generarCodigo');

// LOGIN
exports.login = async (req, res) => {
    try {
        const { usuario, password } = req.body;

        if (!usuario || !password) {
            return res.status(400).json({
                msg: 'Usuario y contraseña son obligatorios'
            });
        }

        const user = await Usuario.findOne({
            where: { usuario }
        });

        if (!user) {
            return res.status(400).json({
                msg: 'Usuario no existe'
            });
        }

        const validPassword = bcrypt.compareSync(password, user.password);

        if (!validPassword) {
            return res.status(400).json({
                msg: 'Password incorrecto'
            });
        }

        const token = generarJWT(user);

        res.json({
            token,
            usuario: {
                id: user.id,
                nombre: user.nombre,
                rol: user.rol
            }
        });

    } catch (error) {
        console.error('❌ Error en login:', error);
        res.status(500).json({
            msg: 'Error en login',
            error: error.message
        });
    }
};

// REGISTRAR USUARIO (ADMIN crea árbitros)
exports.registrar = async (req, res) => {
    try {
        const { nombre, email, rol } = req.body;

        if (!nombre || !email || !rol) {
            return res.status(400).json({ msg: 'Faltan campos obligatorios' });
        }

        // Verificar que el email no exista ya
        const existe = await Usuario.findOne({ where: { email } });
        if (existe) {
            return res.status(400).json({ msg: 'Ya existe un usuario con ese email' });
        }

        // Generar código único
        const codigoAcceso = generarCodigoAcceso(rol);

        const nuevoUsuario = await Usuario.create({
            nombre,
            email,
            usuario: email.split('@')[0],   // auto-generado
            password: null,                 // sin password (solo Google)
            rol,
            estado: 'inactivo',             // inactivo hasta que use el código
            codigoAcceso,
            codigoUsado: false
        });

        // Enviar código por email (opcional pero recomendado)
        // await enviarCodigoPorEmail(email, codigoAcceso);

        res.json({
            msg: 'Usuario creado. El código de acceso fue enviado.',
            usuario: {
                id: nuevoUsuario.id,
                nombre: nuevoUsuario.nombre,
                email: nuevoUsuario.email,
                rol: nuevoUsuario.rol
            }
            // ⚠️ OJO: NO devolver el código en la respuesta en producción
            // Solo devolverlo en desarrollo para pruebas
        });

    } catch (error) {
        console.error('❌ Error creando usuario:', error);
        res.status(500).json({ msg: 'Error creando usuario' });
    }
};

// LOGIN CON GOOGLE
exports.loginWithGoogle = async (req, res) => {
    try {
        const { idToken } = req.body;

        const ticket = await client.verifyIdToken({
            idToken,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();
        const { sub: googleId, email, name } = payload;

        // Buscar por googleId o email
        let user = await Usuario.findOne({ where: { googleId } });
        if (!user) user = await Usuario.findOne({ where: { email } });

        // 🎯 Si no existe
        if (!user) {
            const totalUsuarios = await Usuario.count();
            const esPrimerUsuario = totalUsuarios === 0;

            user = await Usuario.create({
                nombre: name,
                usuario: email.split('@')[0] + '_' + googleId.substring(0, 6),
                email,
                googleId,
                password: null,
                rol: esPrimerUsuario ? 'SUPER_ADMIN' : 'PENDIENTE',   // 👈 CAMBIO
                estado: esPrimerUsuario ? 'activo' : 'pendiente'
            });

            console.log(
                esPrimerUsuario
                    ? `👑 SUPER_ADMIN creado con Google: ${email}`
                    : `⏳ Usuario pendiente: ${email}`
            );

            // Si NO es el primero, no darle acceso
            if (!esPrimerUsuario) {
                return res.status(403).json({
                    requiereAprobacion: true,
                    msg: 'Tu cuenta fue creada pero está pendiente de aprobación. Contacta al coordinador del torneo.'
                });
            }
        } else if (!user.googleId) {
            // Vincular googleId si es usuario existente
            await user.update({ googleId });
        }

        // Verificar estado
        if (user.estado !== 'activo') {
            return res.status(403).json({
                msg: 'Tu cuenta está pendiente de aprobación por un administrador.'
            });
        }

        const token = generarJWT(user);

        res.json({
            token,
            usuario: {
                id: user.id,
                nombre: user.nombre,
                rol: user.rol,
                email: user.email
            }
        });

    } catch (error) {
        console.error('❌ Error en loginWithGoogle:', error);
        res.status(401).json({ msg: 'Token de Google inválido' });
    }
};

exports.verificarCodigo = async (req, res) => {
    try {
        const { idToken, codigo } = req.body;

        if (!idToken || !codigo) {
            return res.status(400).json({ msg: 'Faltan datos' });
        }

        // 1. Verificar token de Google
        const ticket = await client.verifyIdToken({
            idToken,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();
        const { sub: googleId, email } = payload;

        // 2. Buscar usuario
        const user = await Usuario.findOne({ where: { email } });

        if (!user) {
            return res.status(404).json({ msg: 'Usuario no encontrado' });
        }

        // 3. Verificar código
        if (user.codigoAcceso !== codigo.trim().toUpperCase()) {
            return res.status(401).json({ msg: 'Código incorrecto' });
        }

        if (user.codigoUsado) {
            return res.status(400).json({ msg: 'Este código ya fue usado' });
        }

        // 4. Verificar expiración (si la implementaste)
        if (user.codigoExpira && new Date() > new Date(user.codigoExpira)) {
            return res.status(401).json({ msg: 'El código ha expirado' });
        }

        // 5. Vincular Google y activar
        await user.update({
            googleId,
            codigoUsado: true,
            codigoAcceso: null,
            estado: 'activo'
        });

        // 6. Generar JWT
        const token = generarJWT(user);

        console.log(`✅ Usuario vinculado con Google: ${email}`);

        res.json({
            token,
            usuario: {
                id: user.id,
                nombre: user.nombre,
                rol: user.rol,
                email: user.email
            },
            mensaje: `¡Bienvenido ${user.nombre}!`
        });

    } catch (error) {
        console.error('❌ Error en verificarCodigo:', error);
        res.status(500).json({ msg: 'Error verificando código' });
    }
};

exports.registroPublico = async (req, res) => {
    try {
        const { nombre, email, usuario, password } = req.body;

        if (!nombre || !email || !usuario || !password) {
            return res.status(400).json({ msg: 'Todos los campos son obligatorios' });
        }

        const existeEmail = await Usuario.findOne({ where: { email } });
        if (existeEmail) {
            return res.status(400).json({ msg: 'Ya existe un usuario con ese email' });
        }

        const existeUsuario = await Usuario.findOne({ where: { usuario } });
        if (existeUsuario) {
            return res.status(400).json({ msg: 'Ese nombre de usuario ya está en uso' });
        }

        const salt = bcrypt.genSaltSync();
        const passwordHash = bcrypt.hashSync(password, salt);

        // 🎯 ¿Es el primer usuario del sistema?
        const totalUsuarios = await Usuario.count();
        const esPrimerUsuario = totalUsuarios === 0;

        const nuevoUsuario = await Usuario.create({
            nombre,
            usuario,
            email,
            password: passwordHash,
            rol: esPrimerUsuario ? 'SUPER_ADMIN' : 'PENDIENTE',   // 👈 CAMBIO
            estado: esPrimerUsuario ? 'activo' : 'pendiente'
        });

        if (!esPrimerUsuario) {
            return res.json({
                requiereAprobacion: true,
                msg: 'Cuenta creada. Espera la aprobación del administrador.'
            });
        }

        const token = generarJWT(nuevoUsuario);

        res.json({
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