// ============================================
// user.service.ts (create this if it doesn't exist)
// ============================================

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environments';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient) { }

  getRiders(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}?role=rider`);
  }

  getUser(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }
  getUsers(): Observable<any> {
    return this.http.get<any>(this.apiUrl);
  }
}
