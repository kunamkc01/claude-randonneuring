// frontend/src/app/services/auth.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Router } from '@angular/router';
import { environment } from '../../environments/environments'

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  isGlobalAdmin: boolean;
}

interface Rider {
  id: string;
  riderNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
}

interface AuthResponse {
  token: string;
  user?: User;
  rider?: Rider;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = `${environment.apiUrl}/auth`;
  private currentUserSubject = new BehaviorSubject<User | Rider | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  private isRiderSubject = new BehaviorSubject<boolean>(false);
  public isRider$ = this.isRiderSubject.asObservable();
  
  // Store redirect URL for after login
  public redirectUrl: string | null = null;

  constructor(
    private http: HttpClient,
    private router: Router
  ) {
    const storedUser = localStorage.getItem('currentUser');
    const isRider = localStorage.getItem('isRider') === 'true';
    
    if (storedUser) {
      this.currentUserSubject.next(JSON.parse(storedUser));
      this.isRiderSubject.next(isRider);
    }
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, { email, password })
      .pipe(
        tap(response => {
          localStorage.setItem('token', response.token);
          localStorage.setItem('currentUser', JSON.stringify(response.user));
          localStorage.setItem('isRider', 'false');
          this.currentUserSubject.next(response.user!);
          this.isRiderSubject.next(false);
        })
      );
  }

  riderLogin(riderNumber: string, pin: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/rider-login`, { riderNumber, pin })
      .pipe(
        tap(response => {
          localStorage.setItem('token', response.token);
          localStorage.setItem('currentUser', JSON.stringify(response.rider));
          localStorage.setItem('isRider', 'true');
          this.currentUserSubject.next(response.rider!);
          this.isRiderSubject.next(true);
        })
      );
  }

  register(userData: any): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, userData)
      .pipe(
        tap(response => {
          localStorage.setItem('token', response.token);
          localStorage.setItem('currentUser', JSON.stringify(response.user));
          localStorage.setItem('isRider', 'false');
          this.currentUserSubject.next(response.user!);
          this.isRiderSubject.next(false);
        })
      );
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    localStorage.removeItem('isRider');
    this.currentUserSubject.next(null);
    this.isRiderSubject.next(false);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  getCurrentUser(): User | Rider | null {
    return this.currentUserSubject.value;
  }

  isGlobalAdmin(): boolean {
    const user = this.getCurrentUser() as User;
    return user?.isGlobalAdmin || false;
  }

  isRider(): boolean {
    return this.isRiderSubject.value;
  }

  generateRiderPin(riderNumber: string, phone: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/rider/generate-pin`, { riderNumber, phone });
  }
}