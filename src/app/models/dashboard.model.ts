// src/app/models/reservation.model.ts

export interface Reservation {
  id: number;
  date_debut: string;           // ISO string ex: "2026-05-09T14:00:00"
  date_fin: string;             // ISO string
  statut: 'ACTIVE' | 'ANNULEE' | 'TERMINEE';
  statut_checkin: 'EN_ATTENTE' | 'CONFIRME' | 'ABSENT';
  date_limite_checkin: string;  // ISO string
  nb_prolongations?: number;

  // Infos place (jointure backend)
  place_id: number;
  place_numero: string;         // ex: "A1", "B4"
  equipements: string;          // ex: "PRISE", "FENETRE"

  // Infos salle (jointure backend)
  salle_nom: string;            // ex: "Salle A"
  salle_etage: number;          // ex: 1
}

export interface ReservationForm {
  place_id: number;
  heure_debut: string;   // ISO string
  duration: string;      // '30min' | '1h' | '2h' | '3h'
}