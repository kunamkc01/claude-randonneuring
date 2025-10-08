// frontend/src/app/guards/role.guard.ts
import { Injectable } from '@angular/core';
import { 
  CanActivate, 
  ActivatedRouteSnapshot, 
  RouterStateSnapshot, 
  Router,
  UrlTree 
} from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root'
})
export class RoleGuard implements CanActivate {
  
  constructor(
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    
    const currentUser = this.authService.getCurrentUser();
    const requiredRoles = route.data['roles'] as Array<string>;

    // If no user is logged in, redirect to login
    if (!currentUser) {
      return this.router.createUrlTree(['/login'], {
        queryParams: { returnUrl: state.url }
      });
    }

    // If no specific roles required, allow access
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    // Check if user is a rider
    const isRider = this.authService.isRider();

    // Check for Global Admin
    if (requiredRoles.includes('globalAdmin') && (currentUser as any).isGlobalAdmin) {
      return true;
    }

    // Check for Rider role
    if (requiredRoles.includes('rider') && isRider) {
      return true;
    }

    // Check for Admin/Volunteer roles (non-rider users)
    if ((requiredRoles.includes('admin') || 
         requiredRoles.includes('clubAdmin') || 
         requiredRoles.includes('volunteer')) && !isRider) {
      return true;
    }

    // User doesn't have required role
    this.snackBar.open('You do not have permission to access this page', 'Close', {
      duration: 3000,
      panelClass: ['error-snackbar']
    });

    // Redirect based on user type
    if (isRider) {
      return this.router.createUrlTree(['/rider-dashboard']);
    } else {
      return this.router.createUrlTree(['/dashboard']);
    }
  }
}

