import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { createRoom, getRooms, deleteRoom } from '../utils/api';

const DashboardPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roomName, setRoomName] = useState('');
  const [creating, setCreating] = useState(false);
  const [joinId, setJoinId] = useState('');

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      const res = await getRooms();
      setRooms(res.data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!roomName) return;
    setCreating(true);
    try {
      const res = await createRoom({ name: roomName });
      setRooms([res.data.room, ...rooms]);
      setRoomName('');
    } catch (err) {
      alert('Error creating room!');
    }
    setCreating(false);
  };

  const handleDeleteRoom = async (roomId) => {
    if (!window.confirm('Delete this room?')) return;
    try {
      await deleteRoom(roomId);
      setRooms(rooms.filter(r => r.roomId !== roomId));
    } catch (err) {
      alert('Error deleting room!');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Navbar */}
      <nav className="bg-gray-800 border-b border-gray-700 px-6 py-4 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">🎨 DrawSync</h1>
        <div className="flex items-center gap-4">
          <span className="text-gray-400">Hi, {user?.username}!</span>
          <button
            onClick={handleLogout}
            className="bg-red-600 px-4 py-2 rounded-lg hover:bg-red-700 text-sm"
          >
            Logout
          </button>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto p-6">
        {/* Create + Join Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">

          {/* Create Room */}
          <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700">
            <h2 className="text-xl font-bold mb-4 text-white">✏️ Create New Room</h2>
            <form onSubmit={handleCreateRoom}>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg p-3 focus:outline-none focus:border-blue-500 mb-3"
                placeholder="Room name..."
                required
              />
              <button
                type="submit"
                disabled={creating}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700"
              >
                {creating ? 'Creating...' : '+ Create Room'}
              </button>
            </form>
          </div>

          {/* Join Room */}
          <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700">
            <h2 className="text-xl font-bold mb-4 text-white">🔗 Join a Room</h2>
            <input
              type="text"
              value={joinId}
              onChange={(e) => setJoinId(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg p-3 focus:outline-none focus:border-blue-500 mb-3"
              placeholder="Enter Room ID..."
            />
            <button
              onClick={() => joinId && navigate(`/whiteboard/${joinId}`)}
              className="w-full bg-green-600 text-white py-3 rounded-lg font-medium hover:bg-green-700"
            >
              Join Room →
            </button>
          </div>
        </div>

        {/* My Rooms */}
        <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700">
          <h2 className="text-xl font-bold mb-4 text-white">📋 My Rooms</h2>

          {loading ? (
            <p className="text-gray-400">Loading...</p>
          ) : rooms.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-400 text-lg">No rooms yet!</p>
              <p className="text-gray-500 text-sm mt-2">Create your first whiteboard room above</p>
            </div>
          ) : (
            <div className="space-y-3">
              {rooms.map((room) => (
                <div key={room._id} className="bg-gray-700 rounded-xl p-4 flex justify-between items-center hover:bg-gray-600 transition">
                  <div>
                    <h3 className="font-semibold text-white">{room.name}</h3>
                    <p className="text-gray-400 text-sm mt-1">
                      Room ID: <span className="text-blue-400 font-mono">{room.roomId}</span>
                    </p>
                    <p className="text-gray-500 text-xs mt-1">
                      {new Date(room.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => navigator.clipboard.writeText(room.roomId)}
                      className="bg-gray-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-gray-500"
                    >
                      📋 Copy ID
                    </button>
                    <button
                      onClick={() => navigate(`/whiteboard/${room.roomId}`)}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
                    >
                      Open →
                    </button>
                    <button
                      onClick={() => handleDeleteRoom(room.roomId)}
                      className="bg-red-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-red-700"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;