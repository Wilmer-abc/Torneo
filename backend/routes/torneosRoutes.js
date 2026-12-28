// torneosRoutes.js
const express = require('express');
const router = express.Router();
const validarJWT = require('../middleware/authMiddleware');
const { esAdmin } = require('../middleware/roleMiddleware');
const {
  listar, obtenerPorId, crear, actualizar, cambiarEstado, eliminar
} = require('../controllers/torneosController');
const multer = require('multer');
const path = require('path');
const fs = require('fs');


const uploadDir = path.join(__dirname, '..', 'uploads', 'torneos');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `torneo_${req.params.id}_${Date.now()}${ext}`);
  }
});
const upload = multer({ storage });

router.post('/:id/logo', esAdmin, upload.single('logo'), (req, res) => {
  if (!req.file) return res.status(400).json({ msg: 'No se subió imagen' });
  const url = `/uploads/torneos/${req.file.filename}`;
  res.json({ msg: 'Logo subido', logo_url: url });
});

router.use(validarJWT);

router.get('/', esAdmin, listar);
router.get('/:id', esAdmin, obtenerPorId);
router.post('/', esAdmin, crear);
router.put('/:id', esAdmin, actualizar);
router.patch('/:id/estado', esAdmin, cambiarEstado);
router.delete('/:id', esAdmin, eliminar);   // 👈 esta es la única

module.exports = router;