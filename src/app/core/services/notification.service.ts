import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { io, Socket } from 'socket.io-client';

export interface Notification {
  id:      number;
  type:    'register' | 'reservation' | 'annulation' | 'block';
  message: string;
  time:    string;
  read:    boolean;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {

  private socket: Socket;
  private notifications: Notification[] = [];
  private counter = 0;

  private notifs$ = new BehaviorSubject<Notification[]>([]);
  notifications$  = this.notifs$.asObservable();

  get unreadCount(): number {
    return this.notifications.filter(n => !n.read).length;
  }

  constructor() {
    this.socket = io('http://localhost:3000');

    this.socket.on('notification', (data: Omit<Notification, 'id' | 'read'>) => {
      const notif: Notification = {
        ...data,
        id:   ++this.counter,
        read: false,
      };
      this.notifications = [notif, ...this.notifications].slice(0, 50); // max 50
      this.notifs$.next([...this.notifications]);
    });
  }

  markAllRead(): void {
    this.notifications = this.notifications.map(n => ({ ...n, read: true }));
    this.notifs$.next([...this.notifications]);
  }

  markRead(id: number): void {
    this.notifications = this.notifications.map(n =>
      n.id === id ? { ...n, read: true } : n
    );
    this.notifs$.next([...this.notifications]);
  }

  clear(): void {
    this.notifications = [];
    this.notifs$.next([]);
  }
}