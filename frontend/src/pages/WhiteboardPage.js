import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import * as fabric from 'fabric';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { saveCanvas, getRoom } from '../utils/api';

const WhiteboardPage = () => {
  const { roomId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const fabricRef = useRef(null);
  const socketRef = useRef(null);
  const isReceiving = useRef(false);

  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#ffffff');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [participants, setParticipants] = useState([]);
  const [roomName, setRoomName] = useState('');
  const [saving, setSaving] = useState(false);
  const [cursors, setCursors] = useState({});

  useEffect(() => {
    if (fabricRef.current) {
      fabricRef.current.dispose();
      fabricRef.current = null;
    }
    const loadRoom = async () => {
      try {
        const res = await getRoom(roomId);
        setRoomName(res.data.name);

        // Initialize Fabric canvas
        const canvas = new fabric.Canvas(canvasRef.current, {
          width: window.innerWidth - 220,
          height: window.innerHeight - 70,
          backgroundColor: '#1a1a2e',
          isDrawingMode: true,
        });

        // Fix for Fabric.js v6
        const brush = new fabric.PencilBrush(canvas);
        brush.color = '#ffffff';
        brush.width = 3;
        canvas.freeDrawingBrush = brush;

        fabricRef.current = canvas;

        // Load saved canvas
        if (res.data.canvasData) {
          canvas.loadFromJSON(res.data.canvasData, () => {
            canvas.renderAll();
          });
        }

        // Socket connect
        const socket = io(process.env.REACT_APP_API_URL);
        socketRef.current = socket;

        socket.emit('join-room', { roomId, username: user?.username });

        socket.on('user-joined', ({ username }) => {
          setParticipants(prev => [...prev, username]);
        });

        socket.on('receive-stroke', (strokeData) => {
          isReceiving.current = true;
          fabric.util.enlivenObjects([strokeData]).then((objects) => {
            objects.forEach(obj => {
              obj.selectable = false;
              canvas.add(obj);
            });
            canvas.renderAll();
            isReceiving.current = false;
          });
        });

        socket.on('receive-cursor', ({ x, y, username: uname, socketId }) => {
          setCursors(prev => ({ ...prev, [socketId]: { x, y, username: uname } }));
        });

        socket.on('canvas-cleared', () => {
          canvas.clear();
          canvas.backgroundColor = '#1a1a2e';
          canvas.renderAll();
        });

        canvas.on('path:created', (e) => {
          if (!isReceiving.current) {
            socket.emit('draw-stroke', { roomId, strokeData: e.path.toObject() });
          }
        });

        canvas.on('mouse:move', (e) => {
          const pointer = canvas.getScenePoint(e.e);
          socket.emit('cursor-move', {
            roomId,
            x: pointer.x,
            y: pointer.y,
            username: user?.username
          });
        });

        const handleResize = () => {
          canvas.setWidth(window.innerWidth - 220);
          canvas.setHeight(window.innerHeight - 70);
          canvas.renderAll();
        };
        window.addEventListener('resize', handleResize);

        return () => {
          socket.disconnect();
          canvas.dispose();
          window.removeEventListener('resize', handleResize);
        };
      } catch (err) {
        console.error(err);
        navigate('/dashboard');
      }
    };

    loadRoom();
  }, [roomId]);

  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    const brush = new fabric.PencilBrush(canvas);

    if (tool === 'pen') {
      canvas.isDrawingMode = true;
      brush.color = color;
      brush.width = strokeWidth;
      canvas.freeDrawingBrush = brush;
    } else if (tool === 'eraser') {
      canvas.isDrawingMode = true;
      brush.color = '#1a1a2e';
      brush.width = 20;
      canvas.freeDrawingBrush = brush;
    } else {
      canvas.isDrawingMode = false;
    }
  }, [tool, color, strokeWidth]);

  const handleClear = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    canvas.clear();
    canvas.backgroundColor = '#1a1a2e';
    canvas.renderAll();
    socketRef.current?.emit('clear-canvas', { roomId });
  };

  const handleSave = async () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    setSaving(true);
    try {
      const canvasData = JSON.stringify(canvas.toJSON());
      await saveCanvas(roomId, canvasData);
      alert('Canvas saved!');
    } catch (err) {
      alert('Error saving!');
    }
    setSaving(false);
  };

  const handleExport = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const dataURL = canvas.toDataURL({ format: 'png', quality: 1 });
    const link = document.createElement('a');
    link.download = `whiteboard-${roomId}.png`;
    link.href = dataURL;
    link.click();
  };

  const tools = [
    { id: 'pen', icon: '✏️', label: 'Pen' },
    { id: 'eraser', icon: '🧹', label: 'Eraser' },
  ];

  const colors = ['#ffffff', '#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff6bff', '#ff9f43'];
  const widths = [2, 4, 8, 16];

  return (
    <div className="flex h-screen bg-gray-900 overflow-hidden">

      {/* Sidebar */}
      <div className="w-52 bg-gray-800 border-r border-gray-700 flex flex-col p-4 gap-4">

        <div>
          <h2 className="text-white font-bold text-lg truncate">{roomName}</h2>
          <p className="text-gray-400 text-xs font-mono">ID: {roomId}</p>
        </div>

        {/* Tools */}
        <div>
          <p className="text-gray-400 text-xs mb-2 uppercase tracking-wider">Tools</p>
          <div className="flex gap-2">
            {tools.map(t => (
              <button
                key={t.id}
                onClick={() => setTool(t.id)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                  tool === t.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {t.icon}
              </button>
            ))}
          </div>
        </div>

        {/* Colors */}
        <div>
          <p className="text-gray-400 text-xs mb-2 uppercase tracking-wider">Color</p>
          <div className="flex flex-wrap gap-2">
            {colors.map(c => (
              <button
                key={c}
                onClick={() => { setColor(c); setTool('pen'); }}
                className={`w-8 h-8 rounded-full border-2 transition ${
                  color === c ? 'border-white scale-110' : 'border-transparent'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
            <input
              type="color"
              value={color}
              onChange={(e) => { setColor(e.target.value); setTool('pen'); }}
              className="w-8 h-8 rounded-full cursor-pointer border-0"
            />
          </div>
        </div>

        {/* Stroke Width */}
        <div>
          <p className="text-gray-400 text-xs mb-2 uppercase tracking-wider">Size</p>
          <div className="flex gap-2">
            {widths.map(w => (
              <button
                key={w}
                onClick={() => setStrokeWidth(w)}
                className={`flex-1 flex items-center justify-center h-8 rounded-lg transition ${
                  strokeWidth === w ? 'bg-blue-600' : 'bg-gray-700 hover:bg-gray-600'
                }`}
              >
                <div
                  className="rounded-full bg-white"
                  style={{ width: w, height: w }}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <button
            onClick={handleClear}
            className="bg-red-600 text-white py-2 rounded-lg text-sm hover:bg-red-700"
          >
            🗑️ Clear
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-green-600 text-white py-2 rounded-lg text-sm hover:bg-green-700"
          >
            {saving ? 'Saving...' : '💾 Save'}
          </button>
          <button
            onClick={handleExport}
            className="bg-purple-600 text-white py-2 rounded-lg text-sm hover:bg-purple-700"
          >
            📥 Export PNG
          </button>
          <button
            onClick={() => navigate('/dashboard')}
            className="bg-gray-600 text-white py-2 rounded-lg text-sm hover:bg-gray-500"
          >
            ← Dashboard
          </button>
        </div>

        {/* Participants */}
        <div className="mt-auto">
          <p className="text-gray-400 text-xs mb-2 uppercase tracking-wider">In Room</p>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-400"></div>
              <span className="text-gray-300 text-sm">{user?.username} (you)</span>
            </div>
            {participants.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                <span className="text-gray-300 text-sm">{p}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1 relative overflow-hidden">
        <canvas ref={canvasRef} />

        {/* Live Cursors */}
        {Object.entries(cursors).map(([socketId, cursor]) => (
          <div
            key={socketId}
            className="absolute pointer-events-none"
            style={{ left: cursor.x + 220, top: cursor.y + 70 }}
          >
            <div className="w-3 h-3 bg-blue-400 rounded-full"></div>
            <span className="text-blue-400 text-xs ml-1">{cursor.username}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WhiteboardPage;