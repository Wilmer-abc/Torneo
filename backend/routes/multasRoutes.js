// routes/multasRoutes.js
const express = require('express');
const router = express.Router();
const validarJWT = require('../middleware/authMiddleware');
const { esAdmin } = require('../middleware/roleMiddleware');
const { obtenerMultas, recalcular, marcarPagada } = require('../controllers/multasController');

router.use(validarJWT, esAdmin);

router.get('/torneo/:torneoId', obtenerMultas);
router.post('/torneo/:torneoId/recalcular', recalcular);
router.patch('/:id/pagar', marcarPagada);

module.exports = router;