// utils/generarCodigo.js
const crypto = require('crypto');

function generarCodigoAcceso(rol) {
    const prefijo = rol === 'ADMIN' ? 'ADM' : 'ARB';
    const random = crypto.randomBytes(3).toString('hex').toUpperCase();
    return `${prefijo}-${random}`;
    // Ej: "ARB-X7K9M2"
}

module.exports = { generarCodigoAcceso };