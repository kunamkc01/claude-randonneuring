// frontend/src/app/components/rider-dashboard/rider-dashboard.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';
import { RiderService } from '../../services/rider.service';
import { EventService } from '../../services/event.service';
import { CheckinService } from '../../services/checkin.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { environment } from '@/environments';
import { CheckinDialogComponent } from './checkin-dialog.component';


interface Segment {
  from: string;
  to: string;
  distance: string;
  time: string;
  speed: string;
}

interface OverallStats {
  totalDistance: string;
  totalTime: string;
  avgSpeed: string;
}

interface Analytics {
  segments: Segment[];
  overall: OverallStats;
  checkins: any[];
}

@Component({
  selector: 'app-rider-dashboard',
  templateUrl: './rider-dashboard.component.html',
  styleUrls: ['./rider-dashboard.component.scss']
})
export class RiderDashboardComponent implements OnInit, OnDestroy {
  rider: any;
  events: any[] = [];
  selectedEvent: any = null;
  checkins: any[] = [];
  analytics: Analytics | null = null;
  loading = true;
  loadingAnalytics = false;
  displayedColumns = ['controlPoint', 'type', 'checkinTime', 'status'];
  
  private destroy$ = new Subject<void>();

  constructor(
    private authService: AuthService,
    private riderService: RiderService,
    private checkinService: CheckinService,
    private eventService: EventService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.rider = this.authService.getCurrentUser();
    
    if (!this.rider) {
      this.snackBar.open('Please login as a rider', 'Close', { duration: 3000 });
      this.router.navigate(['/login']);
      return;
    }

    this.loadRiderData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadRiderData(): void {
    this.loading = true;
    
    this.riderService.getRiderEvents(this.rider.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (events) => {
          this.events = events;
          console.log(events)
          // Auto-select the most recent upcoming or ongoing event
          if (events.length > 0) {
            const upcomingEvent = events.find((e: any) => 
              new Date(e.Event.startTime) > new Date()
            );
            const ongoingEvent = events.find((e: any) => {
              const startTime = new Date(e.Event.startTime);
              const endTime = new Date(startTime.getTime() + e.Event.timeLimit * 60000);
              const now = new Date();
              return now >= startTime && now <= endTime;
            });
            
            this.selectEvent(ongoingEvent?.Event || upcomingEvent?.Event || events[0].Event);
            console.log(this.selectedEvent);
          }
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading events:', error);
          this.snackBar.open('Error loading events', 'Close', { duration: 3000 });
          this.loading = false;
        }
      });
  }

  selectEvent(event: any): void {
    this.selectedEvent = event;
    this.loadCheckins(event.id);
    this.loadAnalytics(event.id);
    console.log(this.selectedEvent);
  }

  loadCheckins(eventId: string): void {
    this.checkinService.getRiderCheckins(this.rider.id, eventId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (checkins) => {
          this.checkins = checkins.sort((a, b) => 
            a.ControlPoint.sequence - b.ControlPoint.sequence
          );
          console.log(checkins);
        },
        error: (error) => {
          console.error('Error loading check-ins:', error);
          this.snackBar.open('Error loading check-ins', 'Close', { duration: 3000 });
        }
      });
  }

  // Update the hasAnalytics method with proper type handling
  hasAnalytics(): boolean {
    return !!(this.analytics && 
            this.analytics.overall && 
            this.analytics.overall.totalDistance !== undefined);
  }

  loadAnalytics(eventId: string): void {
    this.loadingAnalytics = true;
    
    
    this.checkinService.getRiderAnalytics(this.rider.id, eventId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (analytics) => {
          if (analytics && analytics.overall) {
              this.analytics = analytics;
            } else {
              // Not enough data for analytics
              this.analytics = null;
              console.log('Insufficient data for analytics:', analytics?.message);
            }
          this.loadingAnalytics = false;
        },
        error: (error) => {
          console.log('Analytics not available yet');
          this.analytics = null;
          this.loadingAnalytics = false;
        }
      });
  }

  getCheckinStatus(controlPoint: any): 'completed' | 'pending' | 'upcoming' {
    const checkin = this.checkins.find(c => c.controlPointId === controlPoint.id);
    if (checkin) {
      return 'completed';
    }
    
    // Check if previous control points are completed
    if (controlPoint.sequence === 0) {
      return 'pending';
    }
    
    const previousControlPoints = this.selectedEvent?.controlPoints?.filter(
      (cp: any) => cp.sequence < controlPoint.sequence
    );
    
    const allPreviousCompleted = previousControlPoints?.every((cp: any) => 
      this.checkins.some(c => c.controlPointId === cp.id)
    );
    
    return allPreviousCompleted ? 'pending' : 'upcoming';
  }

  getCheckinForControl(controlPointId: string): any {
    return this.checkins.find(c => c.controlPointId === controlPointId);
  }

  getTimeLimit(): string {
    if (!this.selectedEvent) return '';
    const hours = Math.floor(this.selectedEvent.timeLimit / 60);
    const minutes = this.selectedEvent.timeLimit % 60;
    return `${hours}h ${minutes}m`;
  }

  getEventStatus(event: any): 'upcoming' | 'ongoing' | 'completed' | 'dnf' {
    const startTime = new Date(event.startTime);
    const endTime = new Date(startTime.getTime() + event.timeLimit * 60000);
    const now = new Date();
    
    // Find event rider status
    const eventRider = this.events.find(e => e.Event.id === event.id);
    
    if (eventRider?.status === 'finished') {
      return 'completed';
    }
    
    if (eventRider?.status === 'dnf') {
      return 'dnf';
    }
    
    if (now < startTime) {
      return 'upcoming';
    }
    
    if (now >= startTime && now <= endTime) {
      return 'ongoing';
    }
    
    return 'dnf'; // Past end time without finishing
  }

  getProgressPercentage(): number {
    if (!this.selectedEvent?.controlPoints?.length) return 0;
    
    const totalControls = this.selectedEvent.controlPoints.length;
    const completedControls = this.checkins.length;
    
    return Math.round((completedControls / totalControls) * 100);
  }

  refreshData(): void {
    if (this.selectedEvent) {
      this.loadCheckins(this.selectedEvent.id);
      this.loadAnalytics(this.selectedEvent.id);
    }
  }

  viewEventDetails(): void {
    if (this.selectedEvent) {
      this.router.navigate(['/events', this.selectedEvent.id]);
    }
  }

  logout(): void {
    this.authService.logout();
  }

  formatDateTime(date: string | Date): string {
    return new Date(date).toLocaleString();
  }

  getElapsedTime(): string {
    if (!this.selectedEvent || this.checkins.length === 0) return '0h 0m';
    
    const startCheckin = this.checkins.find(c => c.ControlPoint.type === 'start');
    if (!startCheckin) return '0h 0m';
    
    const latestCheckin = this.checkins[this.checkins.length - 1];
    const elapsed = new Date(latestCheckin.checkinTime).getTime() - 
                   new Date(startCheckin.checkinTime).getTime();
    
    const hours = Math.floor(elapsed / (1000 * 60 * 60));
    const minutes = Math.floor((elapsed % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  }

  getRemainingTime(): string {
    if (!this.selectedEvent) return '0h 0m';
    
    const startCheckin = this.checkins.find(c => c.ControlPoint.type === 'start');
    if (!startCheckin) return `${this.getTimeLimit()}`;
    
    const startTime = new Date(startCheckin.checkinTime);
    const endTime = new Date(startTime.getTime() + this.selectedEvent.timeLimit * 60000);
    const now = new Date();
    const remaining = endTime.getTime() - now.getTime();
    
    if (remaining <= 0) return '0h 0m (Overdue)';
    
    const hours = Math.floor(remaining / (1000 * 60 * 60));
    const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'completed': return 'accent';
      case 'ongoing': return 'primary';
      case 'upcoming': return 'primary';
      case 'dnf': return 'warn';
      default: return '';
    }
  }

  getStatusIcon(status: string): string {
    switch (status) {
      case 'completed': return 'check_circle';
      case 'ongoing': return 'directions_bike';
      case 'upcoming': return 'schedule';
      case 'dnf': return 'cancel';
      default: return 'help';
    }
  }

  viewSelfie(imageUrl: string): void {
    // Open image in a dialog or new window
    window.open(imageUrl, '_blank');
  }

  getImageUrl( imageUrl: string ): string {
    return environment.uploadUrl+imageUrl;
  }

  // Add method to open check-in dialog
  openCheckin(controlPoint: any) {
    // Check if control point is ready for check-in
    const status = this.getCheckinStatus(controlPoint);
    
    if (status === 'upcoming') {
      this.snackBar.open('Complete previous control points first', 'Close', { duration: 3000 });
      return;
    }
    
    if (status === 'completed') {
      this.snackBar.open('Already checked in at this control point', 'Close', { duration: 3000 });
      return;
    }

    const dialogRef = this.dialog.open(CheckinDialogComponent, {
      width: '600px',
      disableClose: true,
      data: {
        riderId: this.rider.id,
        eventId: this.selectedEvent.id,
        controlPoint: controlPoint
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.refreshData();
      }
    });
  }
}