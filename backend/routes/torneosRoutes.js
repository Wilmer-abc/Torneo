// torneosRoutes.js
const express = require('express');
const router = express.Router();
const validarJWT = require('../middleware/authMiddleware');
const { esAdmin } = require('../middleware/roleMiddleware');
const {
  listar, obtenerPorId, crear, actualizar, cambiarEstado, eliminar
} = require('../controllers/torneosController');

router.use(validarJWT);

router.get('/', esAdmin, listar);
router.get('/:id', esAdmin, obtenerPorId);
router.post('/', esAdmin, crear);
router.put('/:id', esAdmin, actualizar);
router.patch('/:id/estado', esAdmin, cambiarEstado);
router.delete('/:id', esAdmin, eliminar);   // 👈 esta es la única

module.exports = router;