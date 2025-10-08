// frontend/src/app/services/rider.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments';

@Injectable({
  providedIn: 'root'
})
export class RiderService {
  private apiUrl = `${environment.apiUrl}/riders`;

  constructor(private http: HttpClient) { }

  getRiders(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl);
  }

  getRider(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  createRider(riderData: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, riderData);
  }

  bulkCreateRiders(riders: any[]): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/bulk`, { riders });
  }

  updateRider(id: string, riderData: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, riderData);
  }

  deleteRider(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }

  resetPin(id: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/reset-pin`, {});
  }

  getRiderEvents(riderId: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/${riderId}/events`);
  }

  bulkImportRiders(formData: FormData): Observable<any> {
    return this.http.post(`${this.apiUrl}/bulk-import`, formData);
  }

}