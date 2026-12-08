// authRoutes.js
const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const bcrypt = require('bcryptjs');

// IMPORT CORRECTO
const { sequelize } = require('../config/database');
const { QueryTypes } = require('sequelize');

// 👇 IMPORTA TODOS los métodos del controlador
const {
  login,
  registrar,
  loginWithGoogle,
  verificarCodigo,
  registroPublico       
} = require('../controllers/authController');

const validarJWT = require('../middleware/authMiddleware');
const { esAdmin } = require('../middleware/roleMiddleware');
const { esArbitro } = require('../middleware/roleMiddleware');
const { esSuperAdmin } = require('../middleware/roleMiddleware');


// =====================================================
// RUTAS DE AUTENTICACIÓN
// =====================================================

// LOGIN tradicional
router.post('/login', login);

// LOGIN con Google
router.post('/google', loginWithGoogle);

// VERIFICAR CÓDIGO (para vincular Google)
router.post('/verificar-codigo', verificarCodigo);

// CREAR USUARIO (solo ADMIN)
router.post('/registrar', validarJWT, esAdmin, registrar);

router.post('/registro-publico', registroPublico);

// CREAR USUARIO (solo SUPER_ADMIN)
router.post('/registrar', validarJWT, esSuperAdmin, registrar);


// =====================================================
// RECUPERAR CONTRASEÑA
// =====================================================

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'El email es obligatorio' });
    }

    const users = await sequelize.query(
      'SELECT * FROM usuarios WHERE email = :email',
      {
        replacements: { email },
        type: QueryTypes.SELECT
      }
    );

    if (users.length === 0) {
      return res.json({ success: true, msg: 'Si el correo existe, recibirás un enlace' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 30);

    await sequelize.query(
      'INSERT INTO password_resets (user_id, token, expires_at) VALUES (:userId, :token, :expiresAt)',
      {
        replacements: { userId: users[0].id, token, expiresAt },
        type: QueryTypes.INSERT
      }
    );

    const resetUrl = `http://localhost:4200/reset-password?token=${token}`;

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS
      }
    });

    await transporter.sendMail({
      from: '"Sistema Torneo" <no-reply@torneo.com>',
      to: email,
      subject: 'Recuperar contraseña',
      html: `<p>Haz clic <a href="${resetUrl}">aquí</a> para restablecer tu contraseña. Expira en 30 min.</p>`
    });

    res.json({ success: true, msg: 'Correo enviado' });

  } catch (error) {
    console.error('❌ Error en forgot-password:', error);
    res.status(500).json({
      success: false,
      message: 'Error al procesar la solicitud',
      error: error.message
    });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ success: false, message: 'Token y nueva contraseña son obligatorios' });
    }

    const rows = await sequelize.query(
      'SELECT * FROM password_resets WHERE token = :token AND used = 0 AND expires_at > NOW()',
      {
        replacements: { token },
        type: QueryTypes.SELECT
      }
    );

    if (rows.length === 0) {
      return res.status(400).json({ success: false, message: 'Token inválido o expirado' });
    }

    const hash = await bcrypt.hash(newPassword, 10);

    await sequelize.query(
      'UPDATE usuarios SET password = :hash WHERE id = :userId',
      {
        replacements: { hash, userId: rows[0].user_id },
        type: QueryTypes.UPDATE
      }
    );

    await sequelize.query(
      'UPDATE password_resets SET used = 1 WHERE id = :id',
      {
        replacements: { id: rows[0].id },
        type: QueryTypes.UPDATE
      }
    );

    res.json({ success: true, msg: 'Contraseña actualizada' });

  } catch (error) {
    console.error('❌ Error en reset-password:', error);
    res.status(500).json({
      success: false,
      message: 'Error al procesar la solicitud',
      error: error.message
    });
  }
});

module.exports = router;