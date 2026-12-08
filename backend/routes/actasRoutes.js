const express = require('express');
const router = express.Router();

const validarJWT = require('../middleware/authMiddleware');
const { esArbitro } = require('../middleware/roleMiddleware');

const {
    obtenerActa,
    iniciarPartido,
    registrarGol,
    eliminarGol,
    registrarTarjeta,
    eliminarTarjeta,
    cerrarActa
} = require('../controllers/actasController');

router.use(validarJWT, esArbitro);

router.get('/partido/:partidoId', obtenerActa);
router.patch('/partido/:partidoId/iniciar', iniciarPartido);
router.patch('/partido/:partidoId/cerrar', cerrarActa);

router.post('/partido/:partidoId/goles', registrarGol);
router.delete('/goles/:id', eliminarGol);

router.post('/partido/:partidoId/tarjetas', registrarTarjeta);
router.delete('/tarjetas/:id', eliminarTarjeta);

module.exports = router;