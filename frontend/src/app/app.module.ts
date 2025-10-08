import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

// Material imports
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTabsModule } from '@angular/material/tabs';
import { MatBadgeModule } from '@angular/material/badge';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import {MatButtonToggleModule} from '@angular/material/button-toggle';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

// Components
import { LoginComponent } from './components/login/login.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { ClubsComponent } from './components/clubs/clubs.component';
import { ClubDetailComponent } from './components/clubs/club-detail.component';
import { EventsComponent } from './components/events/events.component';
import { EventDetailComponent } from './components/events/event-detail.component';
import { RidersComponent } from './components/riders/riders.component';
import { CheckinComponent } from './components/checkin/checkin.component';
import { RiderDashboardComponent } from './components/rider-dashboard/rider-dashboard.component';
import { RiderManagementDialogComponent } from './components/events/rider-management-dialog.component';
import { RiderDetailsDialogComponent } from './components/events/rider-details-dialog.component';
import { ManageTeamDialogComponent } from './components/clubs/manage-team-dialog.component';
import { ManageControlPointDialogComponent } from './components/events/manage-control-point-dialog.component';
import { AssignVolunteersDialogComponent } from './components/events/assign-volunteers-dialog.component';
import { EditRiderDialogComponent } from './components/riders/edit-rider-dialog.component';
import { BulkImportRidersDialogComponent } from './components/riders/bulk-import-riders-dialog.component';
import { CreateRiderDialogComponent } from './components/riders/create-rider-dialog.component';
import { CheckinDialogComponent } from './components/rider-dashboard/checkin-dialog.component';

// Services
import { AuthService } from './services/auth.service';
import { ClubService } from './services/club.service';
import { EventService } from './services/event.service';
import { RiderService } from './services/rider.service';
import { CheckinService } from './services/checkin.service';

// Interceptors
import { AuthInterceptor } from './interceptors/auth.interceptor';

// Guards
import { AuthGuard } from './guards/auth.guard';
import { RoleGuard } from './guards/role.guard';
import { GlobalAdminGuard } from './guards/global-admin.guard';
import { ClubAdminGuard } from './guards/club-admin.guard';
import { RiderGuard } from './guards/rider.guard';
import { NoAuthGuard } from './guards/no-auth.guard';

// Pipes
import { FilterPipe } from './pipes/filter.pipe';

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    DashboardComponent,
    ClubsComponent,
    ClubDetailComponent,
    EventsComponent,
    EventDetailComponent,
    RidersComponent,
    CheckinComponent,
    RiderDashboardComponent,
    RiderManagementDialogComponent,
    RiderDetailsDialogComponent,
    ManageTeamDialogComponent,
    ManageControlPointDialogComponent,
    AssignVolunteersDialogComponent,
    EditRiderDialogComponent,
    CreateRiderDialogComponent,
    BulkImportRidersDialogComponent,
    CheckinDialogComponent,
    FilterPipe
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    BrowserAnimationsModule,
    HttpClientModule,
    ReactiveFormsModule,
    FormsModule,
    // Material Modules
    MatToolbarModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTableModule,
    MatIconModule,
    MatDialogModule,
    MatSnackBarModule,
    MatSidenavModule,
    MatListModule,
    MatMenuModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatCheckboxModule,
    MatTabsModule,
    MatBadgeModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatDividerModule,
    MatButtonToggleModule
  ],
  providers: [
    AuthService,
    ClubService,
    EventService,
    RiderService,
    CheckinService,
    AuthGuard,
    RoleGuard,
    GlobalAdminGuard,
    ClubAdminGuard,
    RiderGuard,
    NoAuthGuard,
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true
    }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }