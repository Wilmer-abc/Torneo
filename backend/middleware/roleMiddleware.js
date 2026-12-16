// middleware/roleMiddleware.js

exports.esSuperAdmin = (req, res, next) => {
  if (req.usuario?.rol !== 'SUPER_ADMIN')
    return res.status(403).json({ msg: 'Solo SUPER_ADMIN' });
  next();
};

exports.esAdmin = (req, res, next) => {
  if (!['SUPER_ADMIN', 'ADMIN', 'ENCARGADO'].includes(req.usuario?.rol))
    return res.status(403).json({ msg: 'No autorizado' });
  next();
};

exports.esArbitro = (req, res, next) => {
  if (req.usuario?.rol !== 'ARBITRO')
    return res.status(403).json({ msg: 'Solo ÁRBITRO' });
  next();
};

// Helper para usar en controllers (no en middleware)
exports.scopePorRol = (req) => {
  const { rol, id, adminId } = req.usuario;
  if (rol === 'ADMIN') return { adminId: id };
  if (rol === 'ENCARGADO') return { adminId };
  if (rol === 'SUPER_ADMIN') return {};
  return null;
};