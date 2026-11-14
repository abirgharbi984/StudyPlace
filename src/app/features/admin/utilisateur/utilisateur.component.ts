import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

export interface Utilisateur {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role: 'ETUDIANT' | 'ADMIN';
  est_bloque: boolean;
  numero_etudiant?: string;
  reservations: number;
  dateInscription: string;
}

@Component({
  selector: 'app-admin-utilisateurs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './utilisateur.component.html',
  styleUrls: ['./utilisateur.component.css'],
})
export class UtilisateursComponent implements OnInit {

  searchQuery = '';
  filterRole: 'tous' | 'ETUDIANT' | 'ADMIN' = 'tous';
  filterStatut: 'tous' | 'actif' | 'bloque' = 'tous';
  confirmDeleteId: number | null = null;
  toastMessage: string | null = null;
  utilisateurs: Utilisateur[] = [];

  constructor(
    private adminService: AdminService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.adminService.getUsers().subscribe({
      next: (users: any[]) => {
        this.utilisateurs = users.map(u => ({
          id:              u.id,
          nom:             u.nom,
          prenom:          u.prenom,
          email:           u.email,
          role:            u.role,
          est_bloque:      !!u.est_bloque,
          numero_etudiant: u.numero_etudiant ?? undefined,
          reservations:    u.reservations ?? 0,
          dateInscription: u.date_inscription
            ? new Date(u.date_inscription).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
            : '—',
        }));
        this.cdr.detectChanges();
      },
      error: (err) => console.error('❌ erreur getUsers:', err)
    });
  }

  get filteredUsers(): Utilisateur[] {
    return this.utilisateurs.filter(u => {
      const matchSearch = !this.searchQuery ||
        `${u.nom} ${u.prenom} ${u.email}`.toLowerCase().includes(this.searchQuery.toLowerCase());
      const matchRole   = this.filterRole   === 'tous' || u.role === this.filterRole;
      const matchStatut = this.filterStatut === 'tous' ||
        (this.filterStatut === 'actif'  && !u.est_bloque) ||
        (this.filterStatut === 'bloque' &&  u.est_bloque);
      return matchSearch && matchRole && matchStatut;
    });
  }

  toggleBlock(user: Utilisateur): void {
    const newStatut = !user.est_bloque;
    this.adminService.blockUser(user.id, newStatut).subscribe({
      next: () => {
        user.est_bloque = newStatut;
        this.showToast(newStatut
          ? `${user.prenom} ${user.nom} a été bloqué`
          : `${user.prenom} ${user.nom} a été débloqué`
        );
        this.cdr.detectChanges();
      },
      error: (err) => console.error('❌ erreur blockUser:', err)
    });
  }

  askDelete(id: number): void {
    this.confirmDeleteId = id;
  }

  confirmDelete(): void {
    if (this.confirmDeleteId === null) return;
    this.adminService.deleteUser(this.confirmDeleteId).subscribe({
      next: () => {
        this.utilisateurs = this.utilisateurs.filter(u => u.id !== this.confirmDeleteId);
        this.showToast('Utilisateur supprimé');
        this.confirmDeleteId = null;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('❌ erreur deleteUser:', err)
    });
  }

  cancelDelete(): void {
    this.confirmDeleteId = null;
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    setTimeout(() => { this.toastMessage = null; }, 3000);
  }
}