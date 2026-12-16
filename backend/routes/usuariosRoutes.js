// routes/usuariosRoutes.js
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const validarJWT = require('../middleware/authMiddleware');
const { esAdmin, esSuperAdmin } = require('../middleware/roleMiddleware');

const {
  listarUsuarios, listarPendientes,
  crearUsuarioTenant,
  setPasswordInicial, aprobarUsuario, rechazarUsuario,
  cambiarRol, desvincularArbitro, eliminarUsuario, listarEquipoDeAdmin
} = require('../controllers/usuariosController');

// Set-password usa JWT temporal, no el middleware normal
const authSetPassword = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ msg: 'No hay token' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = { id: payload.id, purpose: payload.purpose };
    next();
  } catch { return res.status(401).json({ msg: 'Token inválido' }); }
};
router.post('/set-password', authSetPassword, setPasswordInicial);

// A partir de aquí, JWT normal
router.use(validarJWT);

router.get('/', esAdmin, listarUsuarios);
router.get('/:id/equipo', esAdmin, listarEquipoDeAdmin);
router.get('/pendientes', esAdmin, listarPendientes);

// Crear árbitro/encargado en el tenant
router.post('/tenant', esAdmin, crearUsuarioTenant);

router.patch('/:id/aprobar', esAdmin, aprobarUsuario);
router.patch('/:id/rechazar', esAdmin, rechazarUsuario);
router.patch('/:id/desvincular', esAdmin, desvincularArbitro);
router.patch('/:id/cambiar-rol', esSuperAdmin, cambiarRol);
router.delete('/:id', esSuperAdmin, eliminarUsuario);

module.exports = router;