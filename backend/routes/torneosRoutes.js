const express = require('express');
const router = express.Router();

const validarJWT = require('../middleware/authMiddleware');
const { esAdmin } = require('../middleware/roleMiddleware');

const {
    listar,
    obtenerPorId,
    crear,
    actualizar,
    cambiarEstado,
    eliminar
} = require('../controllers/torneosController');

// Todas las rutas requieren autenticación y rol admin
router.use(validarJWT, esAdmin);

router.get('/', listar);
router.get('/:id', obtenerPorId);
router.post('/', crear);
router.put('/:id', actualizar);
router.patch('/:id/estado', cambiarEstado);
router.delete('/:id', eliminar);

module.exports = router;