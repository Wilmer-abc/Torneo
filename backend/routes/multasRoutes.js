// routes/multasRoutes.js
const express = require('express');
const router = express.Router();
const validarJWT = require('../middleware/authMiddleware');
const { esAdmin } = require('../middleware/roleMiddleware');

const {
  obtenerMultas,
  obtenerHistorial,
  pagarMultasJugador,
  cancelarMultasJugador,
  recalcular
} = require('../controllers/multasController');

router.use(validarJWT, esAdmin);

router.get('/torneo/:torneoId', obtenerMultas);
router.get('/torneo/:torneoId/historial', obtenerHistorial);
router.post('/torneo/:torneoId/recalcular', recalcular);
router.patch('/torneo/:torneoId/jugador/:jugadorId/pagar', pagarMultasJugador);
router.patch('/torneo/:torneoId/jugador/:jugadorId/cancelar', cancelarMultasJugador);

module.exports = router;