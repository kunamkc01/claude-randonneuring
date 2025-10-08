// frontend/src/app/guards/club-admin.guard.ts
import { Injectable } from '@angular/core';
import { 
  CanActivate, 
  ActivatedRouteSnapshot, 
  RouterStateSnapshot, 
  Router,
  UrlTree 
} from '@angular/router';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ClubService } from '../services/club.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root'
})
export class ClubAdminGuard implements CanActivate {
  
  constructor(
    private authService: AuthService,
    private clubService: ClubService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    
    // Global admins always have access
    if (this.authService.isGlobalAdmin()) {
      return true;
    }

    const clubId = route.paramMap.get('clubId') || route.queryParamMap.get('clubId');
    
    if (!clubId) {
      // If no club ID in route, allow access (will be checked at component level)
      return true;
    }

    // Check if user is admin of this specific club
    return this.clubService.getClub(clubId).pipe(
      map(club => {
        const currentUser = this.authService.getCurrentUser();
        const isAdmin = club.admins?.some((admin: any) => admin.id === currentUser?.id);

        if (isAdmin) {
          return true;
        }

        this.snackBar.open('Club Admin access required', 'Close', {
          duration: 3000,
          panelClass: ['error-snackbar']
        });

        return this.router.createUrlTree(['/dashboard']);
      }),
      catchError(() => {
        return of(this.router.createUrlTree(['/dashboard']));
      })
    );
  }
}
