// frontend/src/app/components/events/event-detail/event-detail.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { lastValueFrom } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { MatSnackBar } from '@angular/material/snack-bar';
import { EventService } from '../../services/event.service';
import { ClubService } from '../../services/club.service';
import { AuthService } from '../../services/auth.service';
import { Event, Club, ControlPoint } from '../../models';
import { MatDialog } from '@angular/material/dialog';
import { RiderManagementDialogComponent } from './rider-management-dialog.component';
import { RiderDetailsDialogComponent } from './rider-details-dialog.component';
import { environment } from '@/environments';
import { ManageControlPointDialogComponent } from './manage-control-point-dialog.component';
import { AssignVolunteersDialogComponent } from './assign-volunteers-dialog.component';

@Component({
  selector: 'app-event-detail',
  templateUrl: './event-detail.component.html',
  styleUrls: ['./event-detail.component.scss']
})

export class EventDetailComponent implements OnInit, OnDestroy {
  eventId: string | null = null;
  event: Event | null = null;
  eventForm: FormGroup;
  isEditMode = false;
  isCreateMode = false;
  loading = true;
  saving = false;
  
  clubs: Club[] = [];
  controlPoints: ControlPoint[] = [];
  eventRiders: any[] = [];
  
  pictureFile: File | null = null;
  picturePreview: string | null = null;
  gpxFile: File | null = null;
  
  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder,
    private eventService: EventService,
    private clubService: ClubService,
    private authService: AuthService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {
    this.eventForm = this.fb.group({
      clubId: ['', Validators.required],
      name: ['', Validators.required],
      description: [''],
      distance: [0, [Validators.required, Validators.min(1)]],
      distanceUnit: ['km'],
      startTime: ['', Validators.required],
      timeLimit: [0, [Validators.required, Validators.min(1)]],
      rideWithGpsUrl: [''],
      requireGpsTag: [false],
      requireSelfie: [false]
    });
  }

  ngOnInit(): void {
    this.loadClubs();
    
    this.route.paramMap
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        this.eventId = params.get('id');
        
        if (this.eventId === 'new') {
          this.isCreateMode = true;
          this.isEditMode = true;
          this.loading = false;
        } else if (this.eventId) {
          this.loadEvent(this.eventId);
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadClubs(): void {
    this.clubService.getClubs()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (clubs) => {
          this.clubs = clubs;
        },
        error: (error) => {
          console.error('Error loading clubs:', error);
        }
      });
  }

  loadEvent(id: string): void {
    this.loading = true;
    
    this.eventService.getEvent(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (event) => {
          this.event = event;
          this.controlPoints = event.controlPoints || [];
          
          this.eventForm.patchValue({
            clubId: event.clubId,
            name: event.name,
            description: event.description,
            distance: event.distance,
            distanceUnit: event.distanceUnit,
            startTime: event.startTime,
            timeLimit: event.timeLimit,
            rideWithGpsUrl: event.rideWithGpsUrl,
            requireGpsTag: event.requireGpsTag,
            requireSelfie: event.requireSelfie
          });
          
          if (event.picture) {
            this.picturePreview = event.picture;
          }
          
          if (!this.isEditMode) {
            this.eventForm.disable();
          }

          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading event:', error);
          this.snackBar.open('Error loading event details', 'Close', { duration: 3000 });
          this.loading = false;
        }
      });

      // Call in loadEvent method after loading the event:
      this.loadEventRiders();
}

  onPictureSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.pictureFile = file;
      
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.picturePreview = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  onGpxSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.gpxFile = file;
    }
  }

  removePicture(): void {
    this.pictureFile = null;
    this.picturePreview = null;
  }

  removeGpx(): void {
    this.gpxFile = null;
  }

  toggleEditMode(): void {
    this.isEditMode = !this.isEditMode;
    
    if (this.isEditMode) {
      this.eventForm.enable();
    } else {
      this.eventForm.disable();
      if (this.event) {
        this.loadEvent(this.event.id);
      }
    }
  }

  saveEvent(): void {
    if (this.eventForm.invalid) {
      this.snackBar.open('Please fill in all required fields', 'Close', { duration: 3000 });
      return;
    }

    this.saving = true;
    const formData = new FormData();
    
    Object.keys(this.eventForm.value).forEach(key => {
      const value = this.eventForm.value[key];
      if (value !== null && value !== undefined && value !== '') {
        if (key === 'startTime') {
          formData.append(key, new Date(value).toISOString());
        } else {
          formData.append(key, value.toString());
        }
      }
    });
    
    if (this.pictureFile) {
      formData.append('picture', this.pictureFile);
    }
    if (this.gpxFile) {
      formData.append('gpxFile', this.gpxFile);
    }

    if (this.isCreateMode) {
      this.createEvent(formData);
    } else if (this.eventId) {
      this.updateEvent(this.eventId, formData);
    }
  }

  createEvent(formData: FormData): void {
    this.eventService.createEvent(formData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (event) => {
          this.snackBar.open('Event created successfully', 'Close', { duration: 3000 });
          this.router.navigate(['/events', event.id]);
        },
        error: (error) => {
          console.error('Error creating event:', error);
          this.snackBar.open('Error creating event', 'Close', { duration: 3000 });
          this.saving = false;
        }
      });
  }

  updateEvent(id: string, formData: FormData): void {
    this.eventService.updateEvent(id, formData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (event) => {
          this.event = event;
          this.snackBar.open('Event updated successfully', 'Close', { duration: 3000 });
          this.isEditMode = false;
          this.eventForm.disable();
          this.saving = false;
          this.loadEvent(id);
        },
        error: (error) => {
          console.error('Error updating event:', error);
          this.snackBar.open('Error updating event', 'Close', { duration: 3000 });
          this.saving = false;
        }
      });
  }

  deleteEvent(): void {
    if (!this.eventId || !this.event) return;

    const confirmed = confirm(`Are you sure you want to delete ${this.event.name}?`);
    if (!confirmed) return;

    this.eventService.deleteEvent(this.eventId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snackBar.open('Event deleted successfully', 'Close', { duration: 3000 });
          this.router.navigate(['/events']);
        },
        error: (error) => {
          console.error('Error deleting event:', error);
          this.snackBar.open('Error deleting event', 'Close', { duration: 3000 });
        }
      });
  }

  getTimeLimitDisplay(): string {
    const timeLimit = this.eventForm.value.timeLimit || 0;
    const hours = Math.floor(timeLimit / 60);
    const minutes = timeLimit % 60;
    return `${hours}h ${minutes}m`;
  }

  goBack(): void {
    this.router.navigate(['/events']);
  }

  // Add method to load riders:
loadEventRiders(): void {
  if (!this.eventId || this.eventId === 'new') return;
  
  this.eventService.getEventRiders(this.eventId)
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (riders) => {
        console.log(riders);
        this.eventRiders = riders;
      },
      error: (error) => {
        console.error('Error loading event riders:', error);
      }
    });
}

// Add method to open dialog:
openRiderManagement(): void {
  const dialogRef = this.dialog.open(RiderManagementDialogComponent, {
      width: '800px',
      data: { eventId: this.eventId }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadEventRiders();
      }
    });
}
// Add method to remove rider:
removeRider(riderId: string): void {
  const confirmed = confirm('Are you sure you want to remove this rider from the event?');
  if (!confirmed) return;

  this.eventService.removeRider(this.eventId!, riderId)
    .pipe(takeUntil(this.destroy$))
    .subscribe({
        next: () => {
          this.snackBar.open('Rider removed successfully', 'Close', { duration: 3000 });
          this.loadEventRiders();
        },
        error: (error) => {
          console.error('Error removing rider:', error);
          this.snackBar.open('Error removing rider', 'Close', { duration: 3000 });
        }
      });
  }
  // Add method to view rider details:
  viewRiderDetails(rider: any) {
    console.log(rider);
    this.dialog.open(RiderDetailsDialogComponent, {
      width: '600px',
      data: { rider: rider }
    });
  }

  getPictureUrl(): string {
      return environment.uploadUrl+this.event?.picture;
    }
  // Add method to open control point dialog:
  addControlPoint() {
    const existingSequences = this.controlPoints.map(cp => cp.sequence);
    
    const dialogRef = this.dialog.open(ManageControlPointDialogComponent, {
      width: '600px',
      data: { 
        eventId: this.eventId,
        existingSequences
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && this.eventId) {
        this.loadEvent(this.eventId);
      }
    });
  }

  // Add method to edit control point:
  editControlPoint(controlPoint: any) {
    const existingSequences = this.controlPoints
      .filter(cp => cp.id !== controlPoint.id)
      .map(cp => cp.sequence);
    
    const dialogRef = this.dialog.open(ManageControlPointDialogComponent, {
      width: '600px',
      data: { 
        eventId: this.eventId,
        controlPoint,
        existingSequences
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && this.eventId) {
        this.loadEvent(this.eventId);
      }
    });
  }

  // Add method to delete control point:
  async deleteControlPoint(controlPointId: string) {
    const confirmed = confirm('Are you sure you want to delete this control point?');
    if (!confirmed) return;

    try {
      await lastValueFrom(
        this.eventService.deleteControlPoint(this.eventId!, controlPointId)
      );
      this.snackBar.open('Control point deleted successfully', 'Close', { duration: 3000 });
      this.loadEvent(this.eventId!);
    } catch (error) {
      console.error('Error deleting control point:', error);
      this.snackBar.open('Error deleting control point', 'Close', { duration: 3000 });
    }
  }

  // Add method to assign volunteers:
  assignVolunteers(controlPoint: any) {
    const dialogRef = this.dialog.open(AssignVolunteersDialogComponent, {
      width: '800px',
      data: { 
        eventId: this.eventId,
        controlPointId: controlPoint.id,
        controlPointName: controlPoint.name,
        assignedVolunteers: controlPoint.volunteers || []
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && this.eventId) {
        this.loadEvent(this.eventId);
      }
    });
  }

  // Add method to view QR code:
  viewQRCode(controlPoint: any) {
    if (controlPoint.qrCode) {
      // Open QR code in new window or dialog
      const qrWindow = window.open('', '_blank', 'width=400,height=400');
      qrWindow?.document.write(`
        <html>
          <head><title>${controlPoint.name} - QR Code</title></head>
          <body style="display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0;">
            <div style="text-align: center;">
              <h2>${controlPoint.name}</h2>
              <img src="${controlPoint.qrCode}" alt="QR Code" style="max-width: 300px;">
            </div>
          </body>
        </html>
      `);
    } else {
      this.snackBar.open('QR Code not available', 'Close', { duration: 3000 });
    }
  }


  }
