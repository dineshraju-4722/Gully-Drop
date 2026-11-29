import { Client } from '@stomp/stompjs';
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8082/ws';
export class WebSocketService {
    client = null;
    connected = false;
    subscriptions = new Map();
    connectCallbacks = new Set();
    constructor() {
        this.initClient();
    }
    initClient() {
        this.client = new Client({
            brokerURL: WS_URL,
            reconnectDelay: 5000,
            heartbeatIncoming: 4000,
            heartbeatOutgoing: 4000,
            beforeConnect: () => {
                const token = localStorage.getItem('gullydrop_token');
                if (this.client) {
                    this.client.connectHeaders = token ? { Authorization: `Bearer ${token}` } : {};
                }
            },
            onConnect: () => {
                this.connected = true;
                // Re-subscribe all active destinations safely
                this.subscriptions.forEach((sub, dest) => {
                    try {
                        sub.subscription = this.client?.subscribe(dest, sub.callback);
                    }
                    catch (err) {
                        console.warn(`Failed to subscribe to ${dest}:`, err);
                    }
                });
                // Trigger connect callbacks
                this.connectCallbacks.forEach((cb) => {
                    try {
                        cb();
                    }
                    catch (err) {
                        console.warn('Error in onConnect callback:', err);
                    }
                });
            },
            onDisconnect: () => {
                this.connected = false;
            },
            onStompError: (frame) => {
                console.warn('STOMP broker error:', frame.headers['message']);
            },
            onWebSocketClose: () => {
                this.connected = false;
            },
        });
    }
    connect(onConnected) {
        if (onConnected) {
            if (this.connected && this.client?.connected) {
                onConnected();
            }
            else {
                this.connectCallbacks.add(onConnected);
            }
        }
        if (!this.client) {
            this.initClient();
        }
        if (!this.client?.active) {
            this.client?.activate();
        }
    }
    subscribe(destination, callback) {
        const queued = { destination, callback };
        this.subscriptions.set(destination, queued);
        // If already connected, subscribe immediately
        if (this.client && this.client.connected) {
            try {
                queued.subscription = this.client.subscribe(destination, callback);
            }
            catch (err) {
                console.warn(`Direct subscribe failed for ${destination}, will retry on reconnect:`, err);
            }
        }
        else {
            this.connect();
        }
        // Return an idempotent cleanup function
        return () => {
            const existing = this.subscriptions.get(destination);
            if (existing) {
                try {
                    existing.subscription?.unsubscribe();
                }
                catch (e) { }
                this.subscriptions.delete(destination);
            }
        };
    }
    disconnect() {
        this.connected = false;
        this.connectCallbacks.clear();
        this.subscriptions.forEach((sub) => {
            try {
                sub.subscription?.unsubscribe();
            }
            catch (e) { }
        });
        this.subscriptions.clear();
        if (this.client) {
            try {
                this.client.deactivate();
            }
            catch (e) { }
        }
    }
}
export const wsService = new WebSocketService();
