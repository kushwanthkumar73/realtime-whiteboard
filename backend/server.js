const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL,
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/rooms', require('./routes/rooms'));

// Socket.io
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-room', ({ roomId, username }) => {
    socket.join(roomId);
    socket.to(roomId).emit('user-joined', { username, socketId: socket.id });
    console.log(`${username} joined room ${roomId}`);
  });

  socket.on('draw-stroke', ({ roomId, strokeData }) => {
    socket.to(roomId).emit('receive-stroke', strokeData);
  });

  socket.on('cursor-move', ({ roomId, x, y, username }) => {
    socket.to(roomId).emit('receive-cursor', { x, y, username, socketId: socket.id });
  });

  socket.on('clear-canvas', ({ roomId }) => {
    io.to(roomId).emit('canvas-cleared');
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// MongoDB Connect
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('MongoDB connected!');
    server.listen(process.env.PORT || 5000, () => {
      console.log(`Server running on port ${process.env.PORT || 5000}`);
    });
  })
  .catch(err => console.log('MongoDB error:', err));