import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin, interval, Subscription } from 'rxjs';
import { Place, Salle } from '../../../models/place.model';
import { Reservation } from '../../../models/reservation.model';
import { ReservationService } from '../../../core/services/reservation.service';


type SeatStatus = 'available' | 'reserved' | 'occupied';

interface SeatView {
  id: number;
  numero: string;
  status: SeatStatus;
  hasWindow: boolean;
  hasOutlet: boolean;
}

interface TimeSlot {
  time: string;
  taken: boolean;
}

@Component({
  selector: 'app-reservation',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './reservation.component.html',
  styleUrls: ['./reservation.component.css']
})
export class ReservationComponent implements OnInit, OnDestroy {

  // ── Chargement ────────────────────────────────────────────────────────────
  isLoading    = true;
  errorMsg: string | null = null;
  toastMessage: string | null = null;

  // ── Données BDD ───────────────────────────────────────────────────────────
  salles:          Salle[]       = [];
  places:          Place[]       = [];
  mesReservations: Reservation[] = [];

  // ── Salle sélectionnée ────────────────────────────────────────────────────
  selectedSalleId: number | null = null;

  // ── Grille de sièges ──────────────────────────────────────────────────────
  seats: SeatView[] = [];

  // ── Panneau de réservation ────────────────────────────────────────────────
  selectedSeat:     SeatView | null = null;
  selectedSlot      = '08:00';
  selectedDuration  = '2h';
  bookingConfirmed  = false;
  isSubmitting      = false;
  isCheckingIn      = false;   // spinner check-in

  img = 'assets/library.jpeg';

  allTimeSlots: string[] = ['08:00','09:00','10:00','11:00','14:00','15:00','16:00','17:00'];
  durations:    string[] = ['30min','1h','2h','3h'];

  // ── Timer countdown (minutes restantes pour check-in) ────────────────────
  countdowns: Record<number, string> = {};  // reservationId → '28:45'
  private timerSub?: Subscription;

  // ── Getters ───────────────────────────────────────────────────────────────
  get availableSlots(): TimeSlot[] {
    return this.allTimeSlots.map(time => ({ time, taken: false }));
  }

  get totalAvailableSeats(): number {
    return this.seats.filter(s => s.status === 'available').length;
  }

  get selectedSeatHasWindow(): boolean { return this.selectedSeat?.hasWindow ?? false; }
  get selectedSeatHasOutlet(): boolean { return this.selectedSeat?.hasOutlet ?? false; }

  // Réservations EN_ATTENTE (check-in pas encore fait)
  get reservationsEnAttente(): Reservation[] {
    return this.mesReservations.filter(r => r.statut_checkin === 'EN_ATTENTE');
  }

  // Réservations déjà confirmées (check-in fait)
  get reservationsConfirmees(): Reservation[] {
    return this.mesReservations.filter(r => r.statut_checkin === 'CONFIRME');
  }

  constructor(
    private reservationService: ReservationService,
    private cdr: ChangeDetectorRef
  ) {}

  // ── Cycle de vie ──────────────────────────────────────────────────────────

  ngOnInit(): void {
    this.loadData();
    // Mise à jour du countdown chaque seconde
    this.timerSub = interval(1000).subscribe(() => {
      this.updateCountdowns();
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy(): void {
    this.timerSub?.unsubscribe();
  }

  // ── Chargement ────────────────────────────────────────────────────────────

  loadData(): void {
    this.isLoading = true;
    this.errorMsg  = null;

    forkJoin({
      salles:          this.reservationService.getSalles(),
      places:          this.reservationService.getPlaces(),
      mesReservations: this.reservationService.getMesReservations()
    }).subscribe({
      next: ({ salles, places, mesReservations }) => {
        this.salles          = salles;
        this.places          = places;
        this.mesReservations = mesReservations;

        if (salles.length && !this.selectedSalleId) {
          this.selectedSalleId = salles[0].id;
        }

        this.buildSeats();
        this.updateCountdowns();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorMsg  = err?.error?.message ?? 'Impossible de charger les données.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // ── Construction de la grille ─────────────────────────────────────────────

  buildSeats(): void {
    const filtered = this.selectedSalleId
      ? this.places.filter(p => p.salle_id === this.selectedSalleId)
      : this.places;

    // IDs des places réservées EN_ATTENTE par cet étudiant → orange
    const reservedIds = new Set(
      this.mesReservations
        .filter(r => r.statut_checkin === 'EN_ATTENTE')
        .map(r => r.place_id)
    );

    this.seats = filtered.map(p => {
      let status: SeatStatus;
      const statutPlace = p.statut as string;
      if (statutPlace === 'LIBRE') {
        status = 'available';
      } else if (statutPlace === 'RESERVEE' && reservedIds.has(p.id)) {
        status = 'reserved';   // orange : réservée par moi, check-in en attente
      } else if (statutPlace === 'RESERVEE') {
        status = 'occupied';   // rouge : réservée par quelqu'un d'autre
      } else {
        status = 'occupied';   // rouge : OCCUPEE (check-in confirmé)
      }

      return {
        id:        p.id,
        numero:    p.numero,
        status,
        hasWindow: p.equipements?.toLowerCase().includes('fenetre') || false,
        hasOutlet: p.equipements?.toLowerCase().includes('prise')   || false,
      };
    });
  }

  // ── Countdown pour les réservations EN_ATTENTE ────────────────────────────

  updateCountdowns(): void {
    const now = Date.now();
    this.reservationsEnAttente.forEach(r => {
      const limite = new Date(r.date_limite_checkin).getTime();
      const diff   = limite - now;
      if (diff <= 0) {
        this.countdowns[r.id] = '00:00';
        // La place sera libérée par le job backend — on rafraîchit les données
        this.reloadIfExpired(r);
      } else {
        const mins = Math.floor(diff / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        this.countdowns[r.id] = `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
      }
    });
  }

  private expiredIds = new Set<number>();

  reloadIfExpired(r: Reservation): void {
    if (this.expiredIds.has(r.id)) return;
    this.expiredIds.add(r.id);
    // Attend 2s puis recharge (le backend aura eu le temps de libérer)
    setTimeout(() => {
      this.loadData();
      this.expiredIds.delete(r.id);
    }, 2000);
  }

  // ── Changement de salle ───────────────────────────────────────────────────

  switchSalle(salleId: number): void {
    this.selectedSalleId = salleId;
    this.clearSeat();
    this.buildSeats();
  }

  // ── Sélection / réservation ───────────────────────────────────────────────

  selectSeat(seat: SeatView): void {
    if (seat.status !== 'available') return;
    this.selectedSeat     = seat;
    this.bookingConfirmed = false;
  }

  selectTimeSlot(time: string): void { this.selectedSlot = time; }
  selectDuration(d: string): void    { this.selectedDuration = d; }

  confirmBooking(): void {
    if (!this.selectedSeat || this.isSubmitting) return;
    this.isSubmitting = true;

    const today  = new Date();
    const [h, m] = this.selectedSlot.split(':').map(Number);
    today.setHours(h, m, 0, 0);

    this.reservationService.creer({
      place_id:    this.selectedSeat.id,
      heure_debut: today.toISOString(),
      duration:    this.selectedDuration
    }).subscribe({
      next: (resa) => {
        this.isSubmitting    = false;
        this.bookingConfirmed = true;
        this.mesReservations = [resa, ...this.mesReservations];

        const seatId = this.selectedSeat!.id;
        // Passe la place en 'reserved' (orange) localement
        this.seats  = this.seats.map(s =>
          s.id === seatId ? { ...s, status: 'reserved' } : s
        );
        this.places = this.places.map(p =>
          p.id === seatId ? { ...p, statut: 'RESERVEE' as any } : p
        );

        this.updateCountdowns();
        this.cdr.detectChanges();
        setTimeout(() => { this.clearSeat(); }, 3000);
      },
      error: (err) => {
        this.isSubmitting = false;
        this.showToast(err?.error?.message ?? 'Erreur lors de la réservation.');
        this.cdr.detectChanges();
      }
    });
  }

  // ── Check-in : "J'arrive" ─────────────────────────────────────────────────

  confirmerArrivee(resa: Reservation): void {
    if (this.isCheckingIn) return;
    this.isCheckingIn = true;

    this.reservationService.confirmerArrivee(resa.id).subscribe({
      next: () => {
        this.isCheckingIn = false;
        // Met à jour la réservation localement : EN_ATTENTE → CONFIRME
        this.mesReservations = this.mesReservations.map(r =>
          r.id === resa.id ? { ...r, statut_checkin: 'CONFIRME' } : r
        );
        // La place passe en 'occupied' (rouge)
        this.seats = this.seats.map(s =>
          s.id === resa.place_id ? { ...s, status: 'occupied' } : s
        );
        delete this.countdowns[resa.id];
        this.showToast(`Check-in confirmé — place ${resa.place_numero} 🎉`);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isCheckingIn = false;
        this.showToast(err?.error?.message ?? 'Erreur lors du check-in.');
        this.cdr.detectChanges();
      }
    });
  }

  // ── Annulation ────────────────────────────────────────────────────────────

  annulerReservation(resa: Reservation): void {
    this.reservationService.annuler(resa.id).subscribe({
      next: () => {
        this.mesReservations = this.mesReservations.filter(r => r.id !== resa.id);
        this.places = this.places.map(p =>
          p.id === resa.place_id ? { ...p, statut: 'LIBRE' } : p
        );
        delete this.countdowns[resa.id];
        this.buildSeats();
        this.showToast(`Réservation place ${resa.place_numero} annulée.`);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.showToast(err?.error?.message ?? "Impossible d'annuler.");
      }
    });
  }

  // ── Utilitaires ───────────────────────────────────────────────────────────

  clearSeat(): void {
    this.selectedSeat     = null;
    this.bookingConfirmed = false;
    this.isSubmitting     = false;
  }

  salleCourante(): Salle | undefined {
    return this.salles.find(s => s.id === this.selectedSalleId);
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleString('fr-FR', {
      weekday: 'short', day: '2-digit', month: 'short',
      hour: '2-digit', minute: '2-digit'
    });
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    this.cdr.detectChanges();
    setTimeout(() => {
      this.toastMessage = null;
      this.cdr.detectChanges();
    }, 3500);
  }
}