// routes/goleadoresRoutes.js
const express = require('express');
const router = express.Router();
const validarJWT = require('../middleware/authMiddleware');
const { esAdmin } = require('../middleware/roleMiddleware');
const { obtenerGoleadores, recalcular } = require('../controllers/goleadoresController');

router.use(validarJWT, esAdmin);

router.get('/torneo/:torneoId', obtenerGoleadores);
router.post('/torneo/:torneoId/recalcular', recalcular);

module.exports = router;