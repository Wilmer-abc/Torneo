// inscripcionesRoutes.js
const express = require('express');
const router = express.Router();

const {
    generarCodigo,
    obtenerInscripcion,
    registrarEquipo,
    estadoEquipoPorCodigo   
} = require('../controllers/inscripcionesController');

const validarJWT = require('../middleware/authMiddleware');
const { esAdmin } = require('../middleware/roleMiddleware');

// 🌐 PÚBLICO (sin auth)
router.get('/:codigo/equipo/:equipoId/estado', estadoEquipoPorCodigo);
router.get('/:codigo', obtenerInscripcion);
router.post('/:codigo/registrar', registrarEquipo);

// 🔒 ADMIN (con auth)
router.post('/torneo/:torneoId/generar', validarJWT, esAdmin, generarCodigo);

module.exports = router;