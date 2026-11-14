import { Component, OnInit, ChangeDetectorRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService, Notification } from '../../../core/services/notification.service';

@Component({
  selector: 'app-admin-notifications',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './notification.component.html',
  styleUrls:  ['./notification.component.css'],
})
export class NotificationComponent implements OnInit {

  isOpen = false;
  notifications: Notification[] = [];
  unreadCount = 0;

  constructor(
    private notifService: NotificationService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.notifService.notifications$.subscribe(notifs => {
      this.notifications = notifs;
      this.unreadCount   = this.notifService.unreadCount;
      this.cdr.detectChanges();
    });
  }

  toggle(): void {
    this.isOpen = !this.isOpen;
    if (this.isOpen) this.notifService.markAllRead();
  }

  // ferme le dropdown si clic en dehors
  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent): void {
    const target = e.target as HTMLElement;
    if (!target.closest('.notif-wrapper')) this.isOpen = false;
  }

  clear(): void { this.notifService.clear(); }

  icon(type: string): string {
  const icons: Record<string, string> = {
    register:    '👤',
    reservation: '📅',
    annulation:  '❌',
    block:       '🔒',
    checkin:     '✅',   // ← nouveau
  };
  return icons[type] ?? '🔔';
}

  formatTime(iso: string): string {
    const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (diff < 60)    return `Il y a ${diff}s`;
    if (diff < 3600)  return `Il y a ${Math.floor(diff / 60)}min`;
    if (diff < 86400) return `Il y a ${Math.floor(diff / 3600)}h`;
    return new Date(iso).toLocaleDateString('fr-FR');
  }
}