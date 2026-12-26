import { Injectable, signal } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { API_BASE_URL } from '../core/api';

export interface OrderEvent {
  orderId: number;
  status: string;
  action: string;
}

@Injectable({ providedIn: 'root' })
export class RealtimeService {
  // The hub is mounted at the API root, not under /api.
  private readonly hubUrl = API_BASE_URL.replace(/\/api\/?$/, '') + '/hubs/orders';
  private connection?: signalR.HubConnection;

  /** True while the SignalR connection is live. */
  readonly connected = signal(false);
  /** Increments on every order change — components react by reloading. */
  readonly events = signal(0);
  readonly lastEvent = signal<OrderEvent | null>(null);

  start(): void {
    if (this.connection) return;

    this.connection = new signalR.HubConnectionBuilder()
      // The hub is anonymous, so we don't send credentials — this keeps the
      // CORS request simple (no Access-Control-Allow-Credentials needed).
      .withUrl(this.hubUrl, { withCredentials: false })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    this.connection.on('orderChanged', (e: OrderEvent) => {
      this.lastEvent.set(e);
      this.events.update((n) => n + 1);
    });

    this.connection.onreconnected(() => this.connected.set(true));
    this.connection.onreconnecting(() => this.connected.set(false));
    this.connection.onclose(() => this.connected.set(false));

    this.connection
      .start()
      .then(() => this.connected.set(true))
      .catch(() => this.connected.set(false));
  }
}
