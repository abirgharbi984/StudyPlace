import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService } from '../../../core/services/admin.service'; // ← import manquant

export interface StatCard {
  label: string;
  value: number | string;
  unit?: string;
  color: 'terra' | 'green' | 'amber' | 'blue';
}

export interface RecentAction {
  type: 'register' | 'reservation' | 'block';
  user: string;
  detail: string;
  time: string;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
})
export class DashboardComponent implements OnInit {

  stats: StatCard[] = [];
  weekData: { day: string; reservations: number }[] = [];
  recentActions: RecentAction[] = [];
  todayIndex = 0;
  readonly maxRes = 70;

  barHeight(v: number): number {
    return (v / this.maxRes) * 100;
  }

  constructor(private adminService: AdminService, private cdr: ChangeDetectorRef) {
    
  } // ← constructor manquant

 ngOnInit(): void {
  this.adminService.getDashboardStats().subscribe({
    next: (stats) => {
      console.log('✅ stats reçues:', stats); // ← ajoute ça
      this.stats = [
        { label: 'Utilisateurs inscrits', value: stats.userCount,        color: 'terra' },
        { label: 'Réservations totales',  value: stats.reservationCount, color: 'amber' },
        { label: "Actifs aujourd'hui",    value: stats.activeToday,      color: 'green' },
        { label: 'Comptes bloqués',       value: stats.blockedCount,     color: 'blue'  },
      ];
      this.weekData = stats.weekData;
      this.recentActions = stats.recentActions;
      this.todayIndex = (new Date().getDay() + 6) % 7;
      this.cdr.detectChanges(); 
    },
    error: (err) => {
      console.error('❌ erreur dashboard:', err); // ← et ça
    }
  });
}
}