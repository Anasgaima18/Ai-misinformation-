import { io, Socket } from 'socket.io-client';
import { TokenManager } from './api';

// Socket.IO client configuration
const SOCKET_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3001';

class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private listeners: Map<string, Set<Function>> = new Map();

  /**
   * Initialize socket connection
   */
  connect(token?: string): Socket {
    if (this.socket?.connected) {
      return this.socket;
    }

    this.socket = io(SOCKET_URL, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
      transports: ['websocket', 'polling'],
      auth: {
        token: token || TokenManager.getAccessToken(),
      },
    });

    this.setupEventHandlers();
    return this.socket;
  }

  /**
   * Setup core event handlers
   */
  private setupEventHandlers(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('🔌 WebSocket connected:', this.socket?.id);
      this.reconnectAttempts = 0;
      this.emit('socket:connected', { id: this.socket?.id });
    });

    this.socket.on('disconnect', (reason) => {
      console.log('🔌 WebSocket disconnected:', reason);
      this.emit('socket:disconnected', { reason });
    });

    this.socket.on('connect_error', (error) => {
      console.error('🔌 WebSocket connection error:', error.message);
      this.reconnectAttempts++;
      this.emit('socket:error', { error: error.message });
    });

    this.socket.on('reconnect', (attemptNumber) => {
      console.log('🔌 WebSocket reconnected after', attemptNumber, 'attempts');
      this.emit('socket:reconnected', { attempts: attemptNumber });
    });

    this.socket.on('reconnect_failed', () => {
      console.error('🔌 WebSocket reconnection failed');
      this.emit('socket:reconnect_failed', {});
    });

    // Application events - forward to local listeners
    const events = [
      'notification',
      'report:new',
      'report:created',
      'report:updated',
      'report:classified',
      'report:verified',
      'analytics:update',
      'stats:update',
      'activity:new',
    ];

    events.forEach((event) => {
      this.socket?.on(event, (data) => {
        this.emit(event, data);
      });
    });
  }

  /**
   * Disconnect socket
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  /**
   * Get socket instance
   */
  getSocket(): Socket | null {
    return this.socket;
  }

  /**
   * Subscribe to an event (add listener)
   */
  subscribe(event: string, callback: Function): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)?.add(callback);
  }

  /**
   * Unsubscribe from an event (remove listener)
   */
  unsubscribe(event: string, callback: Function): void {
    this.listeners.get(event)?.delete(callback);
  }

  /**
   * Join a room/channel on the server
   */
  joinRoom(room: string): void {
    if (!this.socket) return;
    this.socket.emit('join:room', room);
  }

  /**
   * Leave a room/channel on the server
   */
  leaveRoom(room: string): void {
    if (!this.socket) return;
    this.socket.emit('leave:room', room);
  }

  /**
   * Join a report room for updates
   */
  joinReportRoom(reportId: string): void {
    this.joinRoom(`report:${reportId}`);
  }

  /**
   * Leave a report room
   */
  leaveReportRoom(reportId: string): void {
    this.leaveRoom(`report:${reportId}`);
  }

  /**
   * Subscribe to analytics updates
   */
  subscribeToAnalytics(): void {
    if (!this.socket) return;
    this.socket.emit('analytics:subscribe');
  }

  /**
   * Add event listener (alias for subscribe)
   */
  on(event: string, callback: Function): void {
    this.subscribe(event, callback);
  }

  /**
   * Remove event listener (alias for unsubscribe)
   */
  off(event: string, callback: Function): void {
    this.unsubscribe(event, callback);
  }

  /**
   * Emit event to local listeners
   */
  private emit(event: string, data: any): void {
    this.listeners.get(event)?.forEach((callback) => {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error in ${event} listener:`, error);
      }
    });
  }

  /**
   * Send event to server
   */
  send(event: string, data?: any): void {
    if (!this.socket?.connected) {
      console.warn('Socket not connected, cannot send:', event);
      return;
    }
    this.socket.emit(event, data);
  }

  /**
   * Send event with acknowledgment
   */
  sendWithAck<T>(event: string, data?: any): Promise<T> {
    return new Promise((resolve, reject) => {
      if (!this.socket?.connected) {
        reject(new Error('Socket not connected'));
        return;
      }

      this.socket.emit(event, data, (response: T) => {
        resolve(response);
      });

      // Timeout after 10 seconds
      setTimeout(() => {
        reject(new Error('Socket acknowledgment timeout'));
      }, 10000);
    });
  }

  /**
   * Ping server for latency check
   */
  async ping(): Promise<number> {
    const start = Date.now();
    try {
      await this.sendWithAck<{ time: number }>('ping');
      return Date.now() - start;
    } catch {
      return -1;
    }
  }
}

// Export singleton instance
export const socketService = new SocketService();

// React hook for using socket
import { useEffect, useState, useCallback } from 'react';

export function useSocket() {
  const [isConnected, setIsConnected] = useState(socketService.isConnected());
  const [latency, setLatency] = useState<number | null>(null);

  useEffect(() => {
    const handleConnect = () => setIsConnected(true);
    const handleDisconnect = () => setIsConnected(false);

    socketService.on('socket:connected', handleConnect);
    socketService.on('socket:disconnected', handleDisconnect);

    return () => {
      socketService.off('socket:connected', handleConnect);
      socketService.off('socket:disconnected', handleDisconnect);
    };
  }, []);

  const connect = useCallback((token?: string) => {
    socketService.connect(token);
  }, []);

  const disconnect = useCallback(() => {
    socketService.disconnect();
  }, []);

  const checkLatency = useCallback(async () => {
    const ping = await socketService.ping();
    setLatency(ping);
    return ping;
  }, []);

  return {
    isConnected,
    latency,
    connect,
    disconnect,
    checkLatency,
    subscribe: socketService.subscribe.bind(socketService),
    unsubscribe: socketService.unsubscribe.bind(socketService),
    on: socketService.on.bind(socketService),
    off: socketService.off.bind(socketService),
    send: socketService.send.bind(socketService),
  };
}

// Hook for report updates
export function useReportUpdates(reportId: string | null) {
  const [updates, setUpdates] = useState<any[]>([]);

  useEffect(() => {
    if (!reportId) return;

    socketService.joinReportRoom(reportId);

    const handleUpdate = (data: any) => {
      if (data.reportId === reportId) {
        setUpdates((prev) => [...prev, data]);
      }
    };

    socketService.on('report:updated', handleUpdate);
    socketService.on('report:classified', handleUpdate);

    return () => {
      socketService.leaveReportRoom(reportId);
      socketService.off('report:updated', handleUpdate);
      socketService.off('report:classified', handleUpdate);
    };
  }, [reportId]);

  return updates;
}

// Hook for analytics updates
export function useAnalyticsUpdates() {
  const [analyticsData, setAnalyticsData] = useState<any>(null);

  useEffect(() => {
    socketService.subscribeToAnalytics();

    const handleUpdate = (data: any) => {
      setAnalyticsData(data);
    };

    socketService.on('analytics:update', handleUpdate);

    return () => {
      socketService.off('analytics:update', handleUpdate);
    };
  }, []);

  return analyticsData;
}

// Hook for notifications
export function useNotifications() {
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    const handleNotification = (data: any) => {
      setNotifications((prev) => [data, ...prev].slice(0, 50)); // Keep last 50
    };

    socketService.on('notification', handleNotification);

    return () => {
      socketService.off('notification', handleNotification);
    };
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  return {
    notifications,
    clearNotifications,
    removeNotification,
  };
}

export default socketService;
