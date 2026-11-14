// src/app/core/services/place.service.ts
// Pas d'import environment — utilise ApiService exactement comme Feriel

import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Place, PlaceForm, Salle, StatutPlace } from '../../models/place.model';

@Injectable({ providedIn: 'root' })
export class PlaceService {

  constructor(private api: ApiService) {}

  getSalles(): Observable<Salle[]> {
    return this.api.get<Salle[]>('admin/places/salles');
  }

  getAll(salle_id?: number, statut?: StatutPlace): Observable<Place[]> {
    let params = new HttpParams();
    if (salle_id) params = params.set('salle_id', salle_id.toString());
    if (statut)   params = params.set('statut', statut);
    return this.api.get<Place[]>('admin/places', params);
  }

  getById(id: number): Observable<Place> {
    return this.api.get<Place>(`admin/places/${id}`);
  }

  create(data: PlaceForm): Observable<Place> {
    return this.api.post<Place>('admin/places', data);
  }

  update(id: number, data: Partial<PlaceForm>): Observable<Place> {
    return this.api.put<Place>(`admin/places/${id}`, data);
  }

  delete(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`admin/places/${id}`);
  }

  updateStatut(id: number, statut: StatutPlace): Observable<{ message: string }> {
    return this.api.patch<{ message: string }>(`admin/places/${id}/statut`, { statut });
  }
}