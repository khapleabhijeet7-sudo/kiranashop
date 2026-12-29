const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
app.get('/health', (_req, res) => res.json({ ok: true, service: 'kirana-multiplayer' }));
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.ALLOWED_ORIGIN || 'http://localhost:8000' }
});
const players = new Map();

io.on('connection', socket => {
  socket.on('join-room', rawRoom => {
    const room = String(rawRoom || '').trim().slice(0, 24);
    if (!/^[a-zA-Z0-9_-]{3,24}$/.test(room)) {
      socket.emit('room-error', 'Room code must be 3–24 letters, numbers, _ or -.');
      return;
    }
    for (const r of socket.rooms) if (r !== socket.id) socket.leave(r);
    socket.join(room);
    players.set(socket.id, { id: socket.id, x: 0, y: 0, z: 0 });
    socket.emit('room-joined', { room, players: [...(io.sockets.adapter.rooms.get(room) || [])] });
    socket.to(room).emit('player-joined', { id: socket.id });
  });

  socket.on('player-move', data => {
    const current = players.get(socket.id);
    if (!current || !data) return;
    // Clamp movement values to keep the demo protocol bounded.
    current.x = Math.max(-100, Math.min(100, Number(data.x) || 0));
    current.y = Math.max(-10, Math.min(20, Number(data.y) || 0));
    current.z = Math.max(-100, Math.min(100, Number(data.z) || 0));
    for (const room of socket.rooms) if (room !== socket.id) socket.to(room).emit('player-moved', current);
  });

  socket.on('disconnect', () => {
    players.delete(socket.id);
    socket.broadcast.emit('player-left', { id: socket.id });
  });
});

const port = Number(process.env.PORT || 3001);
server.listen(port, () => console.log(`Kirana multiplayer server listening on ${port}`));
