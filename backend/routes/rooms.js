const express = require('express');
const router = express.Router();
const Room = require('../models/Room');
const auth = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

// Create Room
router.post('/', auth, async (req, res) => {
  try {
    const { name } = req.body;
    const roomId = uuidv4().slice(0, 8);

    const room = new Room({
      roomId,
      name,
      createdBy: req.user.id,
      participants: [{ userId: req.user.id, username: req.user.username }]
    });

    await room.save();
    res.status(201).json({ message: 'Room created!', room });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all rooms for user
router.get('/', auth, async (req, res) => {
  try {
    const rooms = await Room.find({ createdBy: req.user.id }).sort({ createdAt: -1 });
    res.json(rooms);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single room
router.get('/:roomId', auth, async (req, res) => {
  try {
    const room = await Room.findOne({ roomId: req.params.roomId });
    if (!room) return res.status(404).json({ error: 'Room not found' });
    res.json(room);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Save canvas data
router.patch('/:roomId/save', auth, async (req, res) => {
  try {
    const { canvasData } = req.body;
    const room = await Room.findOneAndUpdate(
      { roomId: req.params.roomId },
      { canvasData },
      { new: true }
    );
    res.json({ message: 'Canvas saved!', room });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete room
router.delete('/:roomId', auth, async (req, res) => {
  try {
    await Room.findOneAndDelete({ roomId: req.params.roomId });
    res.json({ message: 'Room deleted!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;