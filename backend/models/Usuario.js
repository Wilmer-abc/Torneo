// usuarios.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Usuario = sequelize.define('usuarios', {

    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    nombre: {
        type: DataTypes.STRING,
        allowNull: false
    },

    usuario: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },

    email: {                                  
        type: DataTypes.STRING,
        allowNull: true,                     
        unique: true,
        validate: {
            isEmail: true
        }
    },

    googleId: {                            
        type: DataTypes.STRING,
        allowNull: true,
        unique: true
    },

    password: {
        type: DataTypes.STRING,
        allowNull: true                     
    },

    rol: {
        type: DataTypes.STRING,
        allowNull: false
    },

    estado: {
        type: DataTypes.STRING,
        defaultValue: 'activo'
    }

}, {
    timestamps: true,       
    tableName: 'usuarios',
    createdAt: 'createdAt',  
    updatedAt: 'updatedAt'
});


module.exports = Usuario;
