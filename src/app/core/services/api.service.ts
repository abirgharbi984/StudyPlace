import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ApiService {

  private baseUrl = 'http://localhost:3000/api/';

  constructor(private http: HttpClient) {}
private getHeaders(): HttpHeaders {
  // ✅ cherche dans localStorage ET sessionStorage
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');

  let headers = new HttpHeaders();

  if (token) {
    headers = headers.set('Authorization', `Bearer ${token}`);
  }

  return headers;
}

  get<T>(endpoint: string, params?: HttpParams) {
  return this.http.get<T>(this.baseUrl + endpoint, {
    headers: this.getHeaders(),
    params
  });
}

  post<T>(endpoint: string, data: any) {
    return this.http.post<T>(this.baseUrl + endpoint, data, {
      headers: this.getHeaders()
    });
  }

  put<T>(endpoint: string, data: any) {
    return this.http.put<T>(this.baseUrl + endpoint, data, {
      headers: this.getHeaders()
    });
  }

  patch<T>(endpoint: string, data: any) {
    return this.http.patch<T>(this.baseUrl + endpoint, data, {
      headers: this.getHeaders()
    });
  }

  delete<T>(endpoint: string) {
    return this.http.delete<T>(this.baseUrl + endpoint, {
      headers: this.getHeaders()
    });
  }
  
}