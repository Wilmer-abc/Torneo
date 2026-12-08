const express = require('express');
const router = express.Router();

const validarJWT = require('../middleware/authMiddleware');
const { esAdmin } = require('../middleware/roleMiddleware');

const {
    listarPorTorneo,
    crear,
    crearLote,
    eliminar
} = require('../controllers/horariosController');

router.use(validarJWT, esAdmin);

router.get('/torneo/:torneoId', listarPorTorneo);
router.post('/', crear);
router.post('/lote', crearLote);
router.delete('/:id', eliminar);

module.exports = router;