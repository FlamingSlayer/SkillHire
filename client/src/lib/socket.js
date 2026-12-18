import { io } from 'socket.io-client';

let socketInstance = null;
let lastToken = null;

export function getSocket(userId) {
  const token = localStorage.getItem('accessToken');
  if (!token) return null;

  if (!socketInstance) {
    lastToken = token;
    socketInstance = io('/', {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      auth: { token },
      autoConnect: true,
    });
  } else {
    socketInstance.auth = { token };
    if (lastToken !== token) {
      lastToken = token;
      if (socketInstance.connected) {
        socketInstance.disconnect();
      }
      socketInstance.connect();
    } else if (!socketInstance.connected) {
      socketInstance.connect();
    }
  }

  if (userId) {
    if (socketInstance.connected) {
      socketInstance.emit('join', userId);
    } else {
      socketInstance.once('connect', () => {
        socketInstance?.emit('join', userId);
      });
    }
  }

  return socketInstance;
}

export function disconnectSocket() {
  lastToken = null;
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
