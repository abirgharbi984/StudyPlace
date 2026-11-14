import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Place, Salle } from '../../models/place.model';
import { Reservation, ReservationForm } from '../../models/reservation.model';

@Injectable({ providedIn: 'root' })
export class ReservationService {

  constructor(private api: ApiService) {}

  getSalles(): Observable<Salle[]> {
    return this.api.get<Salle[]>('client/reservations/salles');
  }

  getPlaces(salle_id?: number): Observable<Place[]> {
    let params = new HttpParams();
    if (salle_id) params = params.set('salle_id', salle_id.toString());
    return this.api.get<Place[]>('client/reservations/places', params);
  }

  getMesReservations(): Observable<Reservation[]> {
    return this.api.get<Reservation[]>('client/reservations');
  }

  creer(data: ReservationForm): Observable<Reservation> {
    return this.api.post<Reservation>('client/reservations', data);
  }

  // Confirme l'arrivée physique de l'étudiant (check-in)
  confirmerArrivee(id: number): Observable<{ message: string }> {
    return this.api.patch<{ message: string }>(`client/reservations/${id}/checkin`, {});
  }

  annuler(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`client/reservations/${id}`);
  }
}