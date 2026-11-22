import { Client, IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:8082/ws';

export class WebSocketService {
  private client: Client | null = null;
  private connected: boolean = false;

  public connect(onConnected?: () => void, onError?: (err: any) => void): Client {
    if (this.client && this.connected) {
      if (onConnected) onConnected();
      return this.client;
    }

    this.client = new Client({
      webSocketFactory: () => new SockJS(WS_URL),
      debug: (msg) => {
        // quiet in production
      },
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      onConnect: () => {
        this.connected = true;
        if (onConnected) onConnected();
      },
      onStompError: (frame) => {
        console.warn('STOMP broker error:', frame.headers['message']);
        if (onError) onError(frame);
      },
      onWebSocketClose: () => {
        this.connected = false;
      },
    });

    this.client.activate();
    return this.client;
  }

  public subscribe(destination: string, callback: (message: IMessage) => void) {
    if (!this.client || !this.client.connected) {
      return this.connect(() => {
        this.client?.subscribe(destination, callback);
      });
    }
    return this.client.subscribe(destination, callback);
  }

  public disconnect() {
    if (this.client) {
      this.client.deactivate();
      this.connected = false;
    }
  }
}

export const wsService = new WebSocketService();
