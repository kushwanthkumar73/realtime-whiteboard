import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL + '/api',
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const register = (data) => API.post('/auth/register', data);
export const login = (data) => API.post('/auth/login', data);
export const getProfile = () => API.get('/auth/profile');

export const createRoom = (data) => API.post('/rooms', data);
export const getRooms = () => API.get('/rooms');
export const getRoom = (roomId) => API.get(`/rooms/${roomId}`);
export const saveCanvas = (roomId, canvasData) => API.patch(`/rooms/${roomId}/save`, { canvasData });
export const deleteRoom = (roomId) => API.delete(`/rooms/${roomId}`);

export default API;