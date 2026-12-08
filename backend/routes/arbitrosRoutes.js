const express = require('express');
const router = express.Router();

const validarJWT = require('../middleware/authMiddleware');
const { esAdmin, esArbitro } = require('../middleware/roleMiddleware');

const {
    listar,
    misPartidos,
    detallePartido
} = require('../controllers/arbitrosController');

// Admin: listar árbitros disponibles
router.get('/', validarJWT, esAdmin, listar);

// Árbitro: sus partidos asignados
router.get('/mis-partidos', validarJWT, esArbitro, misPartidos);

// Árbitro: detalle de un partido
router.get('/partido/:id', validarJWT, esArbitro, detallePartido);

module.exports = router;