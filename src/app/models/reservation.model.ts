export interface Reservation {
  id: number;
  date_debut: string;
  date_fin: string;
  statut: 'ACTIVE' | 'ANNULEE' | 'TERMINEE';
  statut_checkin: 'EN_ATTENTE' | 'CONFIRME' | 'ABSENT';
  date_limite_checkin: string;
  nb_prolongations?: number;
  place_id: number;
  place_numero: string;
  equipements: string;
  salle_nom: string;
  salle_etage: number;
}

export interface ReservationForm {
  place_id: number;
  heure_debut: string;   // ISO string
  duration: string;      // '30min' | '1h' | '2h' | '3h'
}