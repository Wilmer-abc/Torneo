// middleware/roleMiddleware.js

exports.esAdmin = (req, res, next) => {
    const { rol } = req.usuario;
    if (rol === 'ADMIN' || rol === 'SUPER_ADMIN') {
        return next();
    }
    return res.status(403).json({ msg: 'Requiere rol de administrador' });
};

// 👇 NUEVO
exports.esSuperAdmin = (req, res, next) => {
    const { rol } = req.usuario;
    if (rol === 'SUPER_ADMIN') {
        return next();
    }
    return res.status(403).json({ msg: 'Requiere rol de SUPER_ADMIN' });
};

exports.esArbitro = (req, res, next) => {
    const { rol } = req.usuario;
    if (rol === 'ARBITRO' || rol === 'ADMIN' || rol === 'SUPER_ADMIN') {
        return next();
    }
    return res.status(403).json({ msg: 'Requiere rol de árbitro' });
};


module.exports = {
    esadmin: exports.esAdmin,
    esAdmin: exports.esAdmin,
    esArbitro: exports.esArbitro,
    esSuperAdmin: exports.esSuperAdmin
};
