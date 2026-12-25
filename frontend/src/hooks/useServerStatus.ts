import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchHealth } from '@/api/client';
import { socket } from '@/api/socket';

export function useServerStatus() {
  const [realtime, setRealtime] = useState(socket.connected);

  useEffect(() => {
    const onConnect = () => setRealtime(true);
    const onDisconnect = () => setRealtime(false);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.connect();
    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.disconnect();
    };
  }, []);

  const health = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    refetchInterval: 10_000,
  });

  return { api: health.isSuccess, realtime };
}
