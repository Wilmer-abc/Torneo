const express = require('express');
const router = express.Router();

const validarJWT = require('../middleware/authMiddleware');
const { esAdmin } = require('../middleware/roleMiddleware');

const {
    listarPorTorneo,
    obtenerPorId,
    generarPartidos,
    crear,
    actualizar,
    asignarArbitro,
    eliminar,
    eliminarTodos
} = require('../controllers/partidosController');

router.use(validarJWT, esAdmin);

router.get('/torneo/:torneoId', listarPorTorneo);
router.post('/torneo/:torneoId/generar', generarPartidos);
router.delete('/torneo/:torneoId/todos', eliminarTodos);

router.get('/:id', obtenerPorId);
router.post('/', crear);
router.put('/:id', actualizar);
router.patch('/:id/arbitro', asignarArbitro);
router.delete('/:id', eliminar);

module.exports = router;