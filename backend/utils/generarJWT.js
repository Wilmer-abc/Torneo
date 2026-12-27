// generarJWT.js
const jwt = require('jsonwebtoken');

function generarJWT(usuario) {

    const payload = {
        id: usuario.id,
        rol: usuario.rol
    };

    return jwt.sign(
        payload,
        process.env.JWT_SECRET,
        {
            expiresIn: '8h'
        }
    );
}

module.exports = generarJWT;
