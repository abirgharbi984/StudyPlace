import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

export interface Reservation {
  id: number;
  etudiant: string;
  email: string;
  place: string;
  zone: string;
  date: string;
  heure: string;
  duree: string;
  statut: 'confirmee' | 'en_attente' | 'annulee';
}

@Component({
  selector: 'app-admin-reservations',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reservation.component.html',
  styleUrls: ['./reservation.component.css'],
})
export class ReservationsComponent implements OnInit {

  filterStatut: 'tous' | 'confirmee' | 'en_attente' | 'annulee' = 'tous';
  filterZone: 'tous' | string = 'tous';
  searchQuery = '';
  toastMessage: string | null = null;
  reservations: Reservation[] = [];

  constructor(
    private adminService: AdminService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadReservations();
  }

  loadReservations(): void {
    this.adminService.getReservations().subscribe({
      next: (rows: any[]) => {
        this.reservations = rows.map(r => {
          const debut = new Date(r.date_debut);
          const fin   = new Date(r.date_fin);

          // Formater la date en français
          const date = debut.toLocaleDateString('fr-FR', {
            weekday: 'long', day: 'numeric', month: 'long'
          });

          // Formater les heures
          const heure = `${debut.getHours().toString().padStart(2,'0')}:${debut.getMinutes().toString().padStart(2,'0')}–${fin.getHours().toString().padStart(2,'0')}:${fin.getMinutes().toString().padStart(2,'0')}`;

          // Calculer la durée
          const diffMin = Math.round((fin.getTime() - debut.getTime()) / 60000);
          const duree = diffMin >= 60 ? `${diffMin / 60}h` : `${diffMin}min`;

          return {
            id:       r.id,
            etudiant: r.etudiant,
            email:    r.email,
            place:    r.place_nom ?? `#${r.place_id}`,
            zone:     r.zone ?? '—',
            date,
            heure,
            duree,
            statut:   r.statut ?? 'en_attente',
          };
        });
        this.cdr.detectChanges();
      },
      error: (err) => console.error('❌ erreur getReservations:', err)
    });
  }

  get filteredReservations(): Reservation[] {
    return this.reservations.filter(r => {
      const matchSearch = !this.searchQuery ||
        `${r.etudiant} ${r.place} ${r.zone}`.toLowerCase().includes(this.searchQuery.toLowerCase());
      const matchStatut = this.filterStatut === 'tous' || r.statut === this.filterStatut;
      const matchZone   = this.filterZone   === 'tous' || r.zone === this.filterZone;
      return matchSearch && matchStatut && matchZone;
    });
  }

  countByStatut(s: Reservation['statut']): number {
    return this.reservations.filter(r => r.statut === s).length;
  }

  updateStatut(res: Reservation, statut: Reservation['statut']): void {
    this.adminService.updateReservation(res.id, statut).subscribe({
      next: () => {
        res.statut = statut;
        const labels: Record<string, string> = {
          confirmee:  'confirmée',
          en_attente: 'mise en attente',
          annulee:    'annulée'
        };
        this.showToast(`Réservation de ${res.etudiant} ${labels[statut]}`);
        this.cdr.detectChanges();
      },
      error: (err) => console.error('❌ erreur updateStatut:', err)
    });
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    setTimeout(() => { this.toastMessage = null; }, 3000);
  }
}