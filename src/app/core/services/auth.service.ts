// core/services/auth.service.ts
import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject } from 'rxjs';
import { tap } from 'rxjs/operators';
import { User } from '../../models/user.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private tokenKey = 'token';
  private userKey = 'user';
  private currentUserSubject = new BehaviorSubject<User | null>(null);

  constructor(private api: ApiService) {
    // Restaure l'utilisateur depuis le stockage (localStorage ou sessionStorage ?)
    // Par défaut on regarde localStorage, mais on pourrait aussi vérifier sessionStorage.
    const storedUser = localStorage.getItem(this.userKey) || sessionStorage.getItem(this.userKey);
    if (storedUser) {
      this.currentUserSubject.next(JSON.parse(storedUser));
    }
  }

register(nom: string, prenom: string, email: string, password: string): Observable<any> {
  return this.api.post('auth/register', { nom, prenom, email, password });
}
  login(email: string, password: string, remember: boolean = true): Observable<{ token: string; user: User }> {
    return this.api.post<{ token: string; user: User }>('auth/login', { email, password })
      .pipe(
        tap(res => {
          const storage = remember ? localStorage : sessionStorage;
          storage.setItem(this.tokenKey, res.token);
          storage.setItem(this.userKey, JSON.stringify(res.user));
          this.currentUserSubject.next(res.user);
        })
      );
  }

  logout(): void {
    // Supprime du localStorage ET sessionStorage pour être sûr
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    sessionStorage.removeItem(this.tokenKey);
    sessionStorage.removeItem(this.userKey);
    this.currentUserSubject.next(null);
  }

  getToken(): string | null {
    // Priorité au localStorage (si remember=true), sinon sessionStorage
    return localStorage.getItem(this.tokenKey) || sessionStorage.getItem(this.tokenKey);
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }
}