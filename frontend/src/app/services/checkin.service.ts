// frontend/src/app/services/checkin.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environments';

@Injectable({
  providedIn: 'root'
})
export class CheckinService {
  private apiUrl = `${environment.apiUrl}/checkins`;
  private offlineCheckins: any[] = [];

  constructor(private http: HttpClient) {
    this.loadOfflineCheckins();
  }

  createCheckin(checkinData: FormData): Observable<any> {
    return this.http.post<any>(this.apiUrl, checkinData);
  }

  qrCheckin(checkinData: FormData): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/qr-checkin`, checkinData);
  }

  getRiderCheckins(riderId: string, eventId?: string) {
    const params:any = eventId ? { eventId } : {};
    return this.http.get<any[]>(`${this.apiUrl}/rider/${riderId}`, { params });
  }

  getEventCheckins(eventId: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/event/${eventId}`);
  }

  updateCheckin(id: string, checkinTime: Date): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, { checkinTime });
  }

  getRiderAnalytics(riderId: string, eventId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/rider/${riderId}/analytics`, { params: { eventId } });
  }

  // Offline functionality
  saveOfflineCheckin(checkinData: any): void {
    this.offlineCheckins.push({
      ...checkinData,
      timestamp: new Date().toISOString()
    });
    this.saveToStorage();
  }

  syncOfflineCheckins(): Observable<any> {
    const formData = new FormData();
    
    this.offlineCheckins.forEach((checkin, index) => {
      formData.append('checkins', JSON.stringify(checkin));
      if (checkin.selfieBlob) {
        formData.append('selfies', checkin.selfieBlob, `selfie-${index}.jpg`);
      }
    });

    return this.http.post<any>(`${this.apiUrl}/sync`, formData);
  }

  clearOfflineCheckins(): void {
    this.offlineCheckins = [];
    this.saveToStorage();
  }

  getOfflineCheckinsCount(): number {
    return this.offlineCheckins.length;
  }

  private loadOfflineCheckins(): void {
    const stored = localStorage.getItem('offlineCheckins');
    if (stored) {
      this.offlineCheckins = JSON.parse(stored);
    }
  }

  private saveToStorage(): void {
    localStorage.setItem('offlineCheckins', JSON.stringify(this.offlineCheckins));
  }
  
}