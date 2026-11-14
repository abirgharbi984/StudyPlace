// src/app/models/place.model.ts

// Enum du diagramme : StatutPlace
export type StatutPlace = 'LIBRE' | 'OCCUPEE' | 'HORS_SERVICE';

export interface Place {
  id: number;
  numero: string;          // ex: "A1", "12", "B04"
  statut: StatutPlace;
  equipements: string;     // ex: "fenetre,prise,ecran"
  positionX: number;
  positionY: number;
  salle_id: number;
  salle_nom?: string;
  salle_etage?: number;
  salle_capacite?: number;
}

export interface Salle {
  id: number;
  nom: string;
  capacite: number;
  etage: number;
  horaires?: string;
  estActive?: boolean;
}

export interface PlaceForm {
  numero: string;
  salle_id: number | null;
  statut: StatutPlace;
  equipements: string;
  positionX: number;
  positionY: number;
}