// equiposRoutes.js
const express = require('express');
const router = express.Router();

const validarJWT = require('../middleware/authMiddleware');
const { esAdmin } = require('../middleware/roleMiddleware');

const {
    listarPorTorneo,
    obtenerPorId,
    crear,
    actualizar,
    cambiarEstadoInscripcion,
    eliminar,
    listarJugadores,
    crearJugador,
    actualizarJugador,
    eliminarJugador
} = require('../controllers/equiposController');

router.use(validarJWT, esAdmin);

// Equipos
router.get('/torneo/:torneoId', listarPorTorneo);
router.get('/:id', obtenerPorId);
router.post('/', crear);
router.put('/:id', actualizar);
router.patch('/:id/estado', cambiarEstadoInscripcion);
router.delete('/:id', eliminar);

// Jugadores
router.get('/:equipoId/jugadores', listarJugadores);
router.post('/:equipoId/jugadores', crearJugador);
router.put('/jugadores/:id', actualizarJugador);
router.delete('/jugadores/:id', eliminarJugador);

module.exports = router;