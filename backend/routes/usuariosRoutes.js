// routes/usuariosRoutes.js
const express = require('express');
const router = express.Router();
const validarJWT = require('../middleware/authMiddleware');
const { esAdmin, esSuperAdmin } = require('../middleware/roleMiddleware');

const {
    listarUsuarios,
    listarPendientes,
    aprobarUsuario,
    rechazarUsuario,
    cambiarRol,
    eliminarUsuario
} = require('../controllers/usuariosController');

// Todas las rutas requieren autenticación
router.use(validarJWT);

// Listar
router.get('/', esAdmin, listarUsuarios);
router.get('/pendientes', esAdmin, listarPendientes);

// Modificar
router.patch('/:id/aprobar', esAdmin, aprobarUsuario);
router.patch('/:id/rechazar', esAdmin, rechazarUsuario);
router.patch('/:id/cambiar-rol', esSuperAdmin, cambiarRol);
router.delete('/:id', esSuperAdmin, eliminarUsuario);

module.exports = router;