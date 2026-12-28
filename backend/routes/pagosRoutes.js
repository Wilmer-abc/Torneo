// routes/pagosRoutes.js
const express = require('express');
const router = express.Router();
const validarJWT = require('../middleware/authMiddleware');
const { esAdmin } = require('../middleware/roleMiddleware');

const {
  listarPorTorneo, listarPorEquipo, registrarPago, anularPago
} = require('../controllers/pagosController');

router.use(validarJWT, esAdmin);

router.get('/torneo/:torneoId', listarPorTorneo);
router.get('/equipo/:equipoId', listarPorEquipo);
router.post('/', registrarPago);
router.patch('/:id/anular', anularPago);

module.exports = router;