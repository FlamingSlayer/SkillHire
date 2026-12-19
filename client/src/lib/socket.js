import { io } from 'socket.io-client';

let socketInstance = null;

export function getSocket(userId) {
  if (!userId) return null;

  if (!socketInstance) {
    socketInstance = io('/', {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      withCredentials: true,
      autoConnect: true,
    });
  } else if (!socketInstance.connected) {
    socketInstance.connect();
  }

  if (socketInstance.connected) {
    socketInstance.emit('join');
  } else {
    socketInstance.once('connect', () => {
      socketInstance?.emit('join');
    });
  }

  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
