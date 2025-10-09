// frontend/src/app/services/event.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environments';

@Injectable({
  providedIn: 'root'
})
export class EventService {
  private apiUrl = `${environment.apiUrl}/events`;

  constructor(private http: HttpClient) { }

  getEvents(clubId?: string) {
    const params:any = clubId ? { clubId } : {};
    return this.http.get<any[]>(this.apiUrl, { params });
  }

  getEvent(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  createEvent(eventData: FormData): Observable<any> {
    return this.http.post<any>(this.apiUrl, eventData);
  }

  updateEvent(id: string, eventData: FormData): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, eventData);
  }

  deleteEvent(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }

  addControlPoint(eventId: string, controlData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${eventId}/control-points`, controlData);
  }

  updateControlPoint(eventId: string, controlId: string, controlData: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${eventId}/control-points/${controlId}`, controlData);
  }

  assignVolunteer(eventId: string, controlId: string, volunteerId: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${eventId}/control-points/${controlId}/volunteers`, { volunteerId });
  }

  addRider(eventId: string, riderId: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${eventId}/riders`, { riderId });
  }

  bulkAddRiders(eventId: string, riderIds: string[]): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${eventId}/riders/bulk`, { riders: riderIds });
  }

  getEventRiders(eventId: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/${eventId}/riders`);
  }
  
  removeRider(eventId: string, riderId: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${eventId}/riders/${riderId}`);
  }
  
  deleteControlPoint(eventId: string, controlPointId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${eventId}/control-points/${controlPointId}`);
  }

  updateEventRiderStatus(eventId: string, eventRiderId: string, status: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${eventId}/riders/${eventRiderId}/status`, { status });
  }

  getEventSummary(eventId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${eventId}/summary`);
  }
 
  getUserClubs(): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/clubs`);
  }
}


