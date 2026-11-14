// src/app/features/client/dashboard/dashboard.component.ts
import { Component, OnInit, AfterViewInit } from '@angular/core';
import { NgClass, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../../core/services/dashboard.service';
import { AuthService } from '../../../core/services/auth.service';
import { Reservation } from '../../../models/reservation.model';

export interface WeekDay {
  day: string;
  hours: number;
}

export interface Quote {
  text: string;
  author: string;
  category: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [NgClass, RouterLink, DatePipe],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
})
export class DashboardComponent implements OnInit, AfterViewInit {

  // ── Infos utilisateur ──────────────────────────────────────────────────────
  userName = '';

  // ── Statistiques (remplies depuis l'API) ──────────────────────────────────
  streakDays = 0;
  hoursThisWeek = 0;
  sessionsThisWeek = 0;
  focusScore = 0;
  favoriteSeat = '—';

  weekData: WeekDay[] = [];
  readonly maxHours = 6;

  /** Index du jour courant dans weekData (0 = Lun, …, 6 = Dim) */
  get todayIndex(): number {
    const day = new Date().getDay(); // 0=Dim
    return day === 0 ? 6 : day - 1;
  }

  // ── Réservations ──────────────────────────────────────────────────────────
  reservations: Reservation[] = [];

  // ── État UI ───────────────────────────────────────────────────────────────
  isLoading = true;
  hasError = false;
  scoreFillWidth = 0;

  // ── Citations ─────────────────────────────────────────────────────────────
  private quotes: Quote[] = [
    { text: "La connaissance s'acquiert par l'expérience, tout le reste n'est que de l'information.", author: 'Albert Einstein', category: 'Science' },
    { text: "L'éducation est l'arme la plus puissante que l'on puisse utiliser pour changer le monde.", author: 'Nelson Mandela',  category: 'Humanisme' },
    { text: 'Investir dans la connaissance paie le meilleur intérêt.', author: 'Benjamin Franklin', category: 'Sagesse' },
    { text: "La racine de l'éducation est amère, mais son fruit est doux.", author: 'Aristote', category: 'Philosophie' },
    { text: "L'imagination est plus importante que la connaissance.", author: 'Albert Einstein', category: 'Science' },
  ];
  private quoteIndex = 0;
  currentQuote!: Quote;

  constructor(
    private dashboardService: DashboardService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    // Nom de l'utilisateur connecté
    const user = this.authService.getCurrentUser();
    this.userName = user?.nom ?? 'Étudiant';

    // Citation initiale
    this.currentQuote = this.quotes[this.quoteIndex];

    // Chargement des données depuis le backend
    this.loadDashboard();
  }

  ngAfterViewInit(): void {
    // La barre de focus sera animée après le chargement (voir loadDashboard)
  }

  /** Charge les statistiques du dashboard depuis l'API */
  loadDashboard(): void {
    this.isLoading = true;
    this.hasError = false;

    this.dashboardService.getDashboardStats().subscribe({
      next: (stats) => {
        this.hoursThisWeek    = stats.hoursThisWeek;
        this.sessionsThisWeek = stats.sessionsThisWeek;
        this.streakDays       = stats.streakDays;
        this.focusScore       = stats.focusScore;
        this.favoriteSeat     = stats.favoriteSeat;
        this.weekData         = stats.weekData;
        this.reservations     = stats.reservations;
        this.isLoading        = false;

        // Animation de la barre de focus
        setTimeout(() => { this.scoreFillWidth = this.focusScore; }, 200);
      },
      error: () => {
        this.hasError = true;
        this.isLoading = false;
      }
    });
  }

  /** Hauteur d'une barre du graphique en % */
  barHeight(hours: number): number {
    return (hours / this.maxHours) * 100;
  }

  /** Passe à la citation suivante */
  nextQuote(): void {
    this.quoteIndex = (this.quoteIndex + 1) % this.quotes.length;
    this.currentQuote = this.quotes[this.quoteIndex];
  }

  /** Formate l'heure d'une réservation pour l'affichage */
  formatReservationTime(res: Reservation): string {
    const debut = new Date(res.date_debut);
    const fin   = new Date(res.date_fin);
    const today = new Date();

    const isToday =
      debut.getDate()     === today.getDate() &&
      debut.getMonth()    === today.getMonth() &&
      debut.getFullYear() === today.getFullYear();

    const timeStr = `${this.pad(debut.getHours())}:${this.pad(debut.getMinutes())} – ${this.pad(fin.getHours())}:${this.pad(fin.getMinutes())}`;

    if (isToday) {
      return `Aujourd'hui · ${timeStr}`;
    }

    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const isTomorrow =
      debut.getDate()     === tomorrow.getDate() &&
      debut.getMonth()    === tomorrow.getMonth() &&
      debut.getFullYear() === tomorrow.getFullYear();

    if (isTomorrow) {
      return `Demain · ${timeStr}`;
    }

    const days = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    return `${days[debut.getDay()]} ${debut.getDate()} · ${timeStr}`;
  }

  /** Retourne le label de statut de check-in */
  statusLabel(res: Reservation): string {
    if (res.statut_checkin === 'CONFIRME') return 'Confirmé';
    if (res.statut_checkin === 'ABSENT')   return 'Absent';
    return 'À venir';
  }

  /** Retourne la classe CSS selon le statut */
  statusClass(res: Reservation): string {
    if (res.statut_checkin === 'CONFIRME') return 'tag-green';
    if (res.statut_checkin === 'ABSENT')   return 'tag-red';
    return 'tag-amber';
  }

  private pad(n: number): string {
    return n.toString().padStart(2, '0');
  }
}