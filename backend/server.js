// server.js
// server.js
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
dotenv.config();

const Usuario = require('./models/Usuario');
const Reservacion = require('./models/Reservacion');
const Torneo = require('./models/Torneo');
const Equipo = require('./models/Equipo');
const Jugador = require('./models/Jugador');
const InscripcionPublica = require('./models/InscripcionPublica');
const HorarioDisponible = require('./models/HorarioDisponible');
const Partido = require('./models/Partido');
const Gol = require('./models/Gol');
const Tarjeta = require('./models/Tarjeta');
const Acta = require('./models/Acta');
const Multa = require('./models/Multa');

const authRoutes = require('./routes/authRoutes');
const usuariosRoutes = require('./routes/usuariosRoutes');
const reservacionesRoutes = require('./routes/reservacionesRoutes');
const posicionesRoutes = require('./routes/posicionesRoutes');
const goleadoresRoutes = require('./routes/goleadoresRoutes');
const horariosRoutes = require('./routes/horariosRoutes');
const partidosRoutes = require('./routes/partidosRoutes');
const multasRoutes = require('./routes/multasRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const arbitrosRoutes = require('./routes/arbitrosRoutes');
const actasRoutes = require('./routes/actasRoutes');
const equiposRoutes = require('./routes/equiposRoutes');
const inscripcionesRoutes = require('./routes/inscripcionesRoutes');
const torneosRoutes = require('./routes/torneosRoutes');
const pagosRoutes = require('./routes/pagosRoutes');

const { conectarDB } = require('./config/database');


// ASOCIACIONES DE MODELOS

Usuario.hasMany(Reservacion, {
    foreignKey: 'creadoPor',
    as: 'reservaciones'
});

Reservacion.belongsTo(Usuario, {
    foreignKey: 'creadoPor',
    as: 'creador'
});

Torneo.hasMany(Equipo, { foreignKey: 'torneo_id', as: 'equipos' });
Equipo.belongsTo(Torneo, { foreignKey: 'torneo_id', as: 'torneo' });

// Equipo ↔ Jugador
Equipo.hasMany(Jugador, { foreignKey: 'equipo_id', as: 'jugadores' });
Jugador.belongsTo(Equipo, { foreignKey: 'equipo_id', as: 'equipo' });

// Torneo ↔ InscripcionPublica
Torneo.hasOne(InscripcionPublica, { foreignKey: 'torneo_id', as: 'inscripcion' });
InscripcionPublica.belongsTo(Torneo, { foreignKey: 'torneo_id', as: 'torneo' });

Torneo.hasMany(HorarioDisponible, { foreignKey: 'torneo_id', as: 'horarios' });
HorarioDisponible.belongsTo(Torneo, { foreignKey: 'torneo_id', as: 'torneo' });

Torneo.hasMany(Partido, { foreignKey: 'torneo_id', as: 'partidos' });
Partido.belongsTo(Torneo, { foreignKey: 'torneo_id', as: 'torneo' });

Partido.belongsTo(Equipo, { foreignKey: 'equipo_local', as: 'local' });
Partido.belongsTo(Equipo, { foreignKey: 'equipo_visitante', as: 'visitante' });
Partido.belongsTo(Usuario, { foreignKey: 'arbitro_id', as: 'arbitro' });

Gol.belongsTo(Partido, { foreignKey: 'partido_id', as: 'partido' });
Gol.belongsTo(Jugador, { foreignKey: 'jugador_id', as: 'jugador' });
Gol.belongsTo(Equipo, { foreignKey: 'equipo_id', as: 'equipo' });

Tarjeta.belongsTo(Partido, { foreignKey: 'partido_id', as: 'partido' });
Tarjeta.belongsTo(Jugador, { foreignKey: 'jugador_id', as: 'jugador' });
Tarjeta.belongsTo(Equipo, { foreignKey: 'equipo_id', as: 'equipo' });

Partido.hasMany(Gol, { foreignKey: 'partido_id', as: 'goles' });
Partido.hasMany(Tarjeta, { foreignKey: 'partido_id', as: 'tarjetas' });

Acta.belongsTo(Partido, { foreignKey: 'partido_id', as: 'partido' });
Acta.belongsTo(Usuario, { foreignKey: 'arbitro_id', as: 'arbitro' });
Partido.hasOne(Acta, { foreignKey: 'partido_id', as: 'acta' });

Multa.belongsTo(Jugador, { foreignKey: 'jugador_id', as: 'jugador' });
Multa.belongsTo(Partido, { foreignKey: 'partido_id', as: 'partido' });
Partido.hasMany(Multa, { foreignKey: 'partido_id', as: 'multas' });

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


// Utilizar Rutas
app.use('/api/auth', authRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/reservaciones', reservacionesRoutes);
app.use('/api/torneos', torneosRoutes);
app.use('/api/equipos', equiposRoutes);
app.use('/api/inscripciones', inscripcionesRoutes); 
app.use('/api/horarios', horariosRoutes);
app.use('/api/partidos', partidosRoutes);
app.use('/api/arbitros', arbitrosRoutes);
app.use('/api/actas', actasRoutes);
app.use('/api/posiciones', posicionesRoutes);
app.use('/api/goleadores', goleadoresRoutes);
app.use('/api/multas', multasRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/pagos', pagosRoutes);
app.use('/uploads', express.static('uploads'));

// Ruta de prueba
app.get('/', (req, res) => {
  res.json({ 
    success: true,
    message: 'API del Campeonato de Fútbol funcionando',
    version: '1.0.0'
  });
});

// IMPORTANTE: Manejo de errores 404
app.use((req, res, next) => {
  res.status(404).json({ 
    success: false, 
    message: 'Ruta no encontrada' 
  });
});

// Manejador de errores global
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).json({ 
    success: false, 
    message: 'Error interno del servidor',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Conectar base de datos
conectarDB();

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`⚽ Servidor del campeonato corriendo en puerto ${PORT}`);
});