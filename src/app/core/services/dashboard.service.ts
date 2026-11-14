// src/app/core/services/dashboard.service.ts
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ReservationService } from './reservation.service';
import { Reservation } from '../../models/reservation.model';

export interface DashboardStats {
  hoursThisWeek: number;
  sessionsThisWeek: number;
  streakDays: number;
  focusScore: number;
  favoriteSeat: string;
  weekData: { day: string; hours: number }[];
  reservations: Reservation[];
}

@Injectable({ providedIn: 'root' })
export class DashboardService {

  constructor(private reservationService: ReservationService) {}

  /** Charge les réservations via ReservationService puis calcule les stats */
  getDashboardStats(): Observable<DashboardStats> {
    return this.reservationService.getMesReservations().pipe(
      map((reservations: Reservation[]) => this.computeStats(reservations))
    );
  }

  /** Calcule toutes les statistiques à partir de la liste des réservations */
  private computeStats(reservations: Reservation[]): DashboardStats {
    const now         = new Date();
    const startOfWeek = this.getStartOfWeek(now);
    const endOfWeek   = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 7);

    // Réservations de cette semaine
    const thisWeek = reservations.filter(r => {
      const debut = new Date(r.date_debut);
      return debut >= startOfWeek && debut < endOfWeek;
    });

    // Heures totales cette semaine
    const hoursThisWeek = thisWeek.reduce((acc, r) => {
      const diff = (new Date(r.date_fin).getTime() - new Date(r.date_debut).getTime())
                   / (1000 * 60 * 60);
      return acc + diff;
    }, 0);

    // Sessions cette semaine
    const sessionsThisWeek = thisWeek.length;

    // Graphique jours Lun→Dim
    const jours   = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    const weekData = jours.map((day, i) => {
      const dayStart = new Date(startOfWeek);
      dayStart.setDate(dayStart.getDate() + i);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayEnd.getDate() + 1);

      const hours = thisWeek
        .filter(r => {
          const d = new Date(r.date_debut);
          return d >= dayStart && d < dayEnd;
        })
        .reduce((acc, r) => {
          return acc + (new Date(r.date_fin).getTime() - new Date(r.date_debut).getTime())
                       / (1000 * 60 * 60);
        }, 0);

      return { day, hours: Math.round(hours * 10) / 10 };
    });

    // Place favorite : place_id le plus fréquent → résolution du numéro ensuite
    const seatCount: Record<number, number> = {};
    reservations.forEach(r => {
      seatCount[r.place_id] = (seatCount[r.place_id] || 0) + 1;
    });

    let favoriteSeat = '—';
    if (Object.keys(seatCount).length > 0) {
      const favId = Number(
        Object.entries(seatCount)
          .sort((a, b) => b[1] - a[1])[0][0]
      );
      const favRes = reservations.find(r => r.place_id === favId);
      favoriteSeat  = favRes?.place_numero ?? `#${favId}`;
    }

    // Streak
    const streakDays = this.computeStreak(reservations);

    // Score focus : % de check-ins confirmés
    const confirmed = reservations.filter(r => r.statut_checkin === 'CONFIRME').length;
    const focusScore = reservations.length > 0
      ? Math.round((confirmed / reservations.length) * 100)
      : 0;

    // Réservations actives à afficher
    const activeReservations = reservations
      .filter(r => r.statut === 'ACTIVE')
      .sort((a, b) => new Date(a.date_debut).getTime() - new Date(b.date_debut).getTime())
      .slice(0, 5);

    return {
      hoursThisWeek:  Math.round(hoursThisWeek * 10) / 10,
      sessionsThisWeek,
      streakDays,
      focusScore,
      favoriteSeat,
      weekData,
      reservations: activeReservations,
    };
  }

  /**
   * Streak = jours consécutifs avec au moins une réservation.
   * - Part d'hier (aujourd'hui pas encore fini).
   * - 2 jours consécutifs sans réservation → reset à 0.
   * - Si réservé aujourd'hui → +1 bonus à la fin.
   */
  private computeStreak(reservations: Reservation[]): number {
    if (reservations.length === 0) return 0;

    const activeDays = new Set<string>();
    reservations.forEach(r => {
      activeDays.add(this.toLocalDateKey(new Date(r.date_debut)));
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayIsActive = activeDays.has(this.toLocalDateKey(today));

    let streak            = 0;
    let consecutiveMissed = 0;

    for (let i = 1; i <= 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);

      if (activeDays.has(this.toLocalDateKey(d))) {
        streak++;
        consecutiveMissed = 0;
      } else {
        consecutiveMissed++;
        if (consecutiveMissed >= 2) break;
      }
    }

    if (todayIsActive) streak++;

    return streak;
  }

  /** Formate une Date en clé locale YYYY-MM-DD */
  private toLocalDateKey(d: Date): string {
    return `${d.getFullYear()}-`
      + `${String(d.getMonth() + 1).padStart(2, '0')}-`
      + `${String(d.getDate()).padStart(2, '0')}`;
  }

  /** Retourne le lundi de la semaine courante à minuit */
  private getStartOfWeek(date: Date): Date {
    const d   = new Date(date);
    const day = d.getDay();
    d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
    d.setHours(0, 0, 0, 0);
    return d;
  }
}