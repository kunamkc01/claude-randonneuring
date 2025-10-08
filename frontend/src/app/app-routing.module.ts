// frontend/src/app/app-routing.module.ts
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { ClubsComponent } from './components/clubs/clubs.component';
import { ClubDetailComponent } from './components/clubs/club-detail.component';
import { EventsComponent } from './components/events/events.component';
import { EventDetailComponent } from './components/events/event-detail.component';
import { RidersComponent } from './components/riders/riders.component';
import { CheckinComponent } from './components/checkin/checkin.component';
import { RiderDashboardComponent } from './components/rider-dashboard/rider-dashboard.component';

// Guards
import { AuthGuard } from './guards/auth.guard';
import { RoleGuard } from './guards/role.guard';
import { GlobalAdminGuard } from './guards/global-admin.guard';
import { ClubAdminGuard } from './guards/club-admin.guard';
import { RiderGuard } from './guards/rider.guard';
import { NoAuthGuard } from './guards/no-auth.guard';

const routes: Routes = [
  // Public routes
  { 
    path: 'login', 
    component: LoginComponent,
    canActivate: [NoAuthGuard] // Redirect to dashboard if already logged in
  },
  
  // Protected routes - require authentication
  { 
    path: 'dashboard', 
    component: DashboardComponent, 
    canActivate: [AuthGuard] 
  },
  
  // Club routes
  { 
    path: 'clubs', 
    component: ClubsComponent, 
    canActivate: [AuthGuard] 
  },
  { 
    path: 'clubs/create', 
    component: ClubDetailComponent, 
    canActivate: [AuthGuard, GlobalAdminGuard] // Only global admins can create clubs
  },
  { 
    path: 'clubs/:id', 
    component: ClubDetailComponent, 
    canActivate: [AuthGuard] 
  },
  { 
    path: 'clubs/:clubId/edit', 
    component: ClubDetailComponent, 
    canActivate: [AuthGuard, ClubAdminGuard] // Club admins and global admins
  },
  
  // Event routes
  { 
    path: 'events', 
    component: EventsComponent, 
    canActivate: [AuthGuard] 
  },
  { 
    path: 'events/create', 
    component: EventDetailComponent, 
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['globalAdmin', 'clubAdmin'] }
  },
  { 
    path: 'events/:id', 
    component: EventDetailComponent, 
    canActivate: [AuthGuard] 
  },
  { 
    path: 'events/:id/edit', 
    component: EventDetailComponent, 
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['globalAdmin', 'clubAdmin'] }
  },
  
  // Rider routes
  { 
    path: 'riders', 
    component: RidersComponent, 
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['globalAdmin', 'clubAdmin'] }
  },
  
  // Check-in routes
  { 
    path: 'checkin', 
    component: CheckinComponent, 
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['globalAdmin', 'clubAdmin', 'volunteer'] }
  },
  
  // Rider dashboard
  { 
    path: 'rider-dashboard', 
    component: RiderDashboardComponent, 
    canActivate: [AuthGuard, RiderGuard] // Only riders
  },
  
  // Default redirects
  { 
    path: '', 
    redirectTo: '/login', 
    pathMatch: 'full' 
  },
  
  // Wildcard route - 404
  { 
    path: '**', 
    redirectTo: '/login' 
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }