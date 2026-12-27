// routes/dashboardRoutes.js
const express = require('express');
const router = express.Router();
const validarJWT = require('../middleware/authMiddleware');
const { esAdmin } = require('../middleware/roleMiddleware');
const { obtenerDashboard } = require('../controllers/dashboardController');

router.use(validarJWT, esAdmin);

router.get('/', obtenerDashboard);

module.exports = router;