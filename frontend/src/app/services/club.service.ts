// frontend/src/app/services/club.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environments';

@Injectable({
  providedIn: 'root'
})
export class ClubService {
  private apiUrl = `${environment.apiUrl}/clubs`;

  constructor(private http: HttpClient) { }

  getClubs(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl);
  }

  getClub(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  createClub(clubData: FormData): Observable<any> {
    return this.http.post<any>(this.apiUrl, clubData);
  }

  updateClub(id: string, clubData: FormData): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, clubData);
  }

  deleteClub(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }

  addAdmin(clubId: string, userId: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${clubId}/admins`, { userId });
  }

  removeAdmin(clubId: string, userId: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${clubId}/admins/${userId}`);
  }

  addVolunteer(clubId: string, userId: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${clubId}/volunteers`, { userId });
  }

  removeVolunteer(clubId: string, userId: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${clubId}/volunteers/${userId}`);
  }

  getAdmins(clubId: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/${clubId}/admins`);
  }

  getVolunteers(clubId: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/${clubId}/volunteers`);
  }
  
  addAdmins(clubId: string, userIds: string[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/${clubId}/admins`, { userIds });
  }

  addVolunteers(clubId: string, userIds: string[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/${clubId}/volunteers`, { userIds });
  }

}




