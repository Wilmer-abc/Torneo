// routes/reservacionesRoutes.js
const express = require('express');
const router = express.Router();

const validarJWT = require('../middleware/authMiddleware');
const { esAdmin } = require('../middleware/roleMiddleware');

const {
    listar,
    resumenSemana,
    listarPorDia,      
    crear,
    cancelar,
    reactivar,
    eliminar,
    reportes
} = require('../controllers/reservacionesController');

router.use(validarJWT, esAdmin);

// ⚠️ ORDEN IMPORTANTE: rutas específicas primero, comodines después

// Específicas (van PRIMERO)
router.get('/resumen', resumenSemana);
router.get('/reportes', reportes);
router.get('/dia/:fecha', listarPorDia);   

// Generales
router.get('/', listar);

// Acciones con :id (van DESPUÉS)
router.post('/', crear);
router.patch('/:id/cancelar', cancelar);
router.patch('/:id/reactivar', reactivar);
router.delete('/:id', eliminar);

module.exports = router;