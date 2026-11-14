import { Injectable } from '@angular/core';
import { ApiService } from './api.service';
export interface DashboardStats {
  userCount:        number;
  reservationCount: number;
  activeToday:      number;
  blockedCount:     number;
  weekData:         { day: string; reservations: number }[];
  recentActions:    { type: 'register'|'reservation'|'block'; user: string; detail: string; time: string }[];
}

export interface HistoriqueReservation {
  id:            number;
  date_debut:    string;
  date_fin:      string;
  statut:        string;
  statut_checkin: string;
  etudiant:      string;
  email:         string;
  place:         string;
  salle:         string;
}

export interface HistoriqueAction {
  type:   string;
  cible:  string;
  email:  string;
  detail: string;
  date:   string;
}export interface HistoriquePlace {
  id:          number;
  numero:      string;
  statut:      string;
  equipements: string;
  salle:       string;
  etage:       number;
}

export interface Historique {
  reservations: HistoriqueReservation[];
  actions:      HistoriqueAction[];
  places:       HistoriquePlace[];       // ← nouveau
}



@Injectable({ providedIn: 'root' })
export class AdminService {
  constructor(private api: ApiService) {}

  getUsers() { return this.api.get<any[]>('admin/users'); }
  blockUser(id: number, est_bloque: boolean) { return this.api.patch(`admin/users/${id}/block`, { est_bloque }); }
  deleteUser(id: number) { return this.api.delete(`admin/users/${id}`); }
  getReservations() { return this.api.get<any[]>('admin/reservations'); }
  updateReservation(id: number, statut: string) { return this.api.patch(`admin/reservations/${id}`, { statut }); }

   getDashboardStats() { return this.api.get<DashboardStats>('admin/dashboard'); }
   

// dans la classe AdminService :
getHistorique() { return this.api.get<Historique>('admin/historique'); }
}