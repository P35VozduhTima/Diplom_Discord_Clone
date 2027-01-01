import { io } from 'socket.io-client';
import { refreshSession } from '@/api/client';
import { useAuthStore } from '@/stores/auth';

export const socket = io({
  autoConnect: false,
  transports: ['websocket'],
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  auth: (callback) => callback({ token: useAuthStore.getState().accessToken }),
});

socket.on('connect_error', async (error) => {
  if (error.message !== 'UNAUTHORIZED' || socket.active) {
    return;
  }
  if (await refreshSession()) {
    socket.connect();
  }
});
