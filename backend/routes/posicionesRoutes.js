// routes/posicionesRoutes.js
const express = require('express');
const router = express.Router();
const validarJWT = require('../middleware/authMiddleware');
const { esAdmin } = require('../middleware/roleMiddleware');
const { obtenerTabla, recalcular } = require('../controllers/posicionesController');

router.use(validarJWT, esAdmin);

router.get('/torneo/:torneoId', obtenerTabla);
router.post('/torneo/:torneoId/recalcular', recalcular);

module.exports = router;