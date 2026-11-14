require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const http    = require('http');
const { Server } = require('socket.io');

const app    = express();
const server = http.createServer(app); // ← remplace app.listen

const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin || origin.startsWith('http://localhost')) callback(null, true);
      else callback(new Error('Not allowed by CORS'));
    },
    credentials: true
  }
});

// ← rend io accessible dans tous les controllers
app.set('io', io);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || origin.startsWith('http://localhost')) callback(null, true);
    else callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));
app.use(express.json());

// ── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth',         require('./routes/auth.routes'));
app.use('/api/reservations',  require('./routes/reservation.routes'));
app.use('/api/admin/places', require('./routes/place.routes'));
app.use('/api/admin',        require('./routes/admin.routes'));
app.use('/api/client/reservations',  require('./routes/reservation.routes'));  // ← Réservations client

app.get('/api', (req, res) => res.json({ message: 'Backend StudyPlace OK' }));

io.on('connection', (socket) => {
  console.log('🔔 Admin connecté via socket:', socket.id);
  socket.on('disconnect', () => {
    console.log('🔕 Socket déconnecté:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {   // ← server.listen, pas app.listen
  console.log(`✅ Backend lancé sur http://localhost:${PORT}`);
});