// middleware/authMiddleware.js
const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');

module.exports = async function validarJWT(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) return res.status(401).json({ msg: 'No hay token' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // Token temporal para setear contraseña inicial
    if (payload.purpose === 'set-password') {
      req.usuario = { id: payload.id, purpose: 'set-password' };
      return next();
    }

    const usuario = await Usuario.findByPk(payload.id, {
      attributes: ['id', 'nombre', 'usuario', 'email', 'rol', 'estado', 'adminId']
    });
    if (!usuario) return res.status(401).json({ msg: 'Usuario no existe' });
    if (usuario.estado !== 'activo') return res.status(403).json({ msg: 'Cuenta no activa' });

    req.usuario = usuario.toJSON();
    next();
  } catch (e) {
    return res.status(401).json({ msg: 'Token inválido' });
  }
};
