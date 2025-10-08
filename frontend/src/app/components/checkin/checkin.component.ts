// ============================================
// checkin.component.ts - REDESIGNED
// ============================================
import { Component, OnInit, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CheckinService } from '../../services/checkin.service';
import { EventService } from '../../services/event.service';
import { MatDialog } from '@angular/material/dialog';
import { BrowserMultiFormatReader } from '@zxing/library';

interface EventSummary {
  totalRiders: number;
  started: number;
  finished: number;
  dnf: number;
  lateFinish: number;
  notStarted: number;
}

@Component({
  selector: 'app-checkin',
  templateUrl: './checkin.component.html',
  styleUrls: ['./checkin.component.scss']
})
export class CheckinComponent implements OnInit, OnDestroy {
  @ViewChild('videoElement') videoElement!: ElementRef<HTMLVideoElement>;

  // Event Data
  events: any[] = [];
  selectedEvent: any = null;
  eventSummary: EventSummary = {
    totalRiders: 0,
    started: 0,
    finished: 0,
    dnf: 0,
    lateFinish: 0,
    notStarted: 0
  };
  controlPointsSummary: any[] = [];
  eventRiders: any[] = [];
  filteredRiders: any[] = [];

  // ADD THIS: Store all checkins for the event
  eventCheckins: any[] = [];

  // Control Points
  selectedControlPoint: any = null;

  // Check-in Methods
  checkinMethod: 'select' | 'manual' | 'qr' = 'select';
  checkinForm: FormGroup;
  riderSearchTerm = '';

  // QR Scanner
  qrScanning = false;
  private codeReader: BrowserMultiFormatReader | null = null;

  // Selfie
  selfieFile: File | null = null;
  selfiePreview: string | null = null;

  // GPS
  currentLocation: { latitude: number; longitude: number } | null = null;

  // Loading States
  loading = false;
  loadingSummary = false;

  constructor(
    private fb: FormBuilder,
    private checkinService: CheckinService,
    private eventService: EventService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {
    this.checkinForm = this.fb.group({
      riderId: ['', Validators.required],
      riderNumber: ['']
    });
  }

  ngOnInit(): void {
    this.loadEvents();
    this.getCurrentLocation();
  }

  ngOnDestroy(): void {
    this.stopQRScanner();
  }

  // ============================================
  // Event Management
  // ============================================
  loadEvents(): void {
    this.eventService.getEvents().subscribe({
      next: (events) => {
        // Only show events that are happening today or in the future
        const now = new Date();
        this.events = events.filter(e => {
          const eventEnd = new Date(new Date(e.startTime).getTime() + e.timeLimit * 60000);
          return eventEnd >= now;
        });
      },
      error: (error) => {
        this.snackBar.open('Error loading events', 'Close', { duration: 3000 });
      }
    });
  }

  async selectEvent(event: any) {
    this.selectedEvent = event;
    this.selectedControlPoint = null;
    await this.loadEventData();
  }

  async loadEventData() {
    if (!this.selectedEvent) return;

    this.loadingSummary = true;

    try {
      // Load event details with control points
      const eventDetail = await this.eventService.getEvent(this.selectedEvent.id).toPromise();
      this.selectedEvent = eventDetail;

      // Load event riders
      const riders = await this.eventService.getEventRiders(this.selectedEvent.id).toPromise();
      this.eventRiders = riders ?? [];
      this.filteredRiders = riders ?? [];

      // ADD THIS: Load all checkins for the event
      this.eventCheckins = await this.checkinService.getEventCheckins(this.selectedEvent.id).toPromise() ?? [];

      // Load event summary from backend
      const summary = await this.eventService.getEventSummary(this.selectedEvent.id).toPromise();
      this.eventSummary = summary.eventSummary;
      this.controlPointsSummary = summary.controlPoints;

      this.loadingSummary = false;
    } catch (error) {
      console.error('Error loading event data:', error);
      this.snackBar.open('Error loading event data', 'Close', { duration: 3000 });
      this.loadingSummary = false;
    }
  }

  getEventStatus(): string {
    if (!this.selectedEvent) return '';

    const now = new Date();
    const eventStart = new Date(this.selectedEvent.startTime);
    const eventEnd = new Date(eventStart.getTime() + this.selectedEvent.timeLimit * 60000);

    if (now < eventStart) return 'upcoming';
    if (now >= eventStart && now <= eventEnd) return 'ongoing';
    return 'finished';
  }

  getTimeRemaining(): string {
    if (!this.selectedEvent) return '';

    const now = new Date();
    const eventStart = new Date(this.selectedEvent.startTime);
    const eventEnd = new Date(eventStart.getTime() + this.selectedEvent.timeLimit * 60000);

    if (now > eventEnd) return 'Event Finished';

    const diff = eventEnd.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    return `${hours}h ${minutes}m remaining`;
  }

  // ============================================
  // Control Point Selection
  // ============================================
  selectControlPoint(cp: any) {
    this.selectedControlPoint = cp;
    this.checkinForm.reset();
    this.riderSearchTerm = '';
    this.filteredRiders = this.eventRiders;
  }

  // ============================================
  // Rider Search & Filter
  // ============================================
  filterRiders() {
    const term = this.riderSearchTerm.toLowerCase();
    this.filteredRiders = this.eventRiders.filter(er => 
      er.Rider.riderNumber.toLowerCase().includes(term) ||
      er.Rider.firstName.toLowerCase().includes(term) ||
      er.Rider.lastName.toLowerCase().includes(term)
    );
  }

  // ============================================
  // Check-in Methods
  // ============================================
  async performCheckin(riderId: string) {
    if (!this.selectedControlPoint) {
      this.snackBar.open('Please select a control point', 'Close', { duration: 3000 });
      return;
    }

    // ADD THIS: Check if already checked in
    if (this.hasCheckedIn(riderId)) {
      const checkin = this.getRiderCheckin(riderId);
      const time = this.formatCheckinTime(checkin.checkinTime);
      this.snackBar.open(
        `Rider already checked in at ${this.selectedControlPoint.name} at ${time}`, 
        'Close', 
        { duration: 5000 }
      );
      return;
    }

    if (!this.currentLocation) {
      this.snackBar.open('GPS location not available', 'Close', { duration: 3000 });
      return;
    }

    this.loading = true;
    const formData = new FormData();

    formData.append('riderId', riderId);
    formData.append('eventId', this.selectedEvent.id);
    formData.append('controlPointId', this.selectedControlPoint.id);
    formData.append('checkinTime', new Date().toISOString());
    formData.append('latitude', this.currentLocation.latitude.toString());
    formData.append('longitude', this.currentLocation.longitude.toString());

    if (this.selfieFile) {
      formData.append('selfie', this.selfieFile);
    }

    try {
      await this.checkinService.createCheckin(formData).toPromise();
      this.snackBar.open('Check-in successful!', 'Close', { duration: 2000 });
      this.checkinForm.reset();
      this.riderSearchTerm = '';
      this.removeSelfie();
      await this.loadEventData();
    } catch (error: any) {
      console.error('Check-in error:', error);
      const errorMsg = error.error?.message || 'Error during check-in';
      this.snackBar.open(errorMsg, 'Close', { duration: 3000 });
    } finally {
      this.loading = false;
    }
  }

  checkinBySelection() {
    const riderId = this.checkinForm.value.riderId;
    if (riderId) {
      this.performCheckin(riderId);
    }
  }

  async checkinByRiderNumber() {
    const riderNumber = this.checkinForm.value.riderNumber;
    if (!riderNumber) {
      this.snackBar.open('Please enter rider number', 'Close', { duration: 3000 });
      return;
    }

    // Find rider by number
    const eventRider = this.eventRiders.find(er => 
      er.Rider.riderNumber.toLowerCase() === riderNumber.toLowerCase()
    );

    if (!eventRider) {
      this.snackBar.open('Rider not found in this event', 'Close', { duration: 3000 });
      return;
    }

    await this.performCheckin(eventRider.Rider.id);
  }

  // ============================================
  // QR Code Scanner
  // ============================================
  async startQRScanner() {
    this.qrScanning = true;
    this.checkinMethod = 'qr';

    try {
      this.codeReader = new BrowserMultiFormatReader();
      const videoElement = this.videoElement.nativeElement;

      await this.codeReader.decodeFromVideoDevice(
        '',
        videoElement,
        async (result, error) => {
          if (result) {
            const qrData = result.getText();
            await this.handleQRCodeScan(qrData);
            this.stopQRScanner();
          }

          if (error && error.name !== 'NotFoundException') {
            console.error('QR scan error:', error);
          }
        }
      );
    } catch (error) {
      console.error('QR Scanner error:', error);
      this.snackBar.open('Unable to access camera', 'Close', { duration: 3000 });
      this.qrScanning = false;
    }
  }

  stopQRScanner() {
    this.qrScanning = false;

    if (this.codeReader) {
      this.codeReader.reset();
      this.codeReader = null;
    }
  }

  async handleQRCodeScan(qrData: string) {
    // QR code should contain rider ID
    const eventRider = this.eventRiders.find(er => er.Rider.id === qrData);

    if (!eventRider) {
      this.snackBar.open('Invalid QR code or rider not in this event', 'Close', { duration: 3000 });
      return;
    }

    await this.performCheckin(qrData);
  }

  // ============================================
  // Mark as DNF
  // ============================================
  async markAsDNF(eventRiderId: string) {
    const confirmed = confirm('Are you sure you want to mark this rider as DNF (Did Not Finish)?');
    if (!confirmed) return;

    try {
      await this.eventService.updateEventRiderStatus(
        this.selectedEvent.id,
        eventRiderId,
        'dnf'
      ).toPromise();

      this.snackBar.open('Rider marked as DNF', 'Close', { duration: 2000 });
      await this.loadEventData();
    } catch (error) {
      console.error('Error marking DNF:', error);
      this.snackBar.open('Error updating rider status', 'Close', { duration: 3000 });
    }
  }

  // ============================================
  // Selfie Management
  // ============================================
  onSelfieSelected(event: any) {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
      this.selfieFile = file;

      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.selfiePreview = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  removeSelfie() {
    this.selfieFile = null;
    this.selfiePreview = null;
  }

  // ============================================
  // GPS
  // ============================================
  getCurrentLocation() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.currentLocation = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          };
        },
        (error) => {
          console.error('GPS error:', error);
        },
        { enableHighAccuracy: true }
      );
    }
  }

  // ============================================
  // Rider Checkin Status Helpers
  // ============================================

  /**
   * Check if a rider has already checked in at the selected control point
   */
  hasCheckedIn(riderId: string): boolean {
    if (!this.selectedControlPoint) return false;
    
    return this.eventCheckins.some(
      checkin => checkin.riderId === riderId && 
                checkin.controlPointId === this.selectedControlPoint.id
    );
  }

  /**
   * Get the checkin details for a rider at the selected control point
   */
  getRiderCheckin(riderId: string): any | null {
    if (!this.selectedControlPoint) return null;
    
    return this.eventCheckins.find(
      checkin => checkin.riderId === riderId && 
                checkin.controlPointId === this.selectedControlPoint.id
    ) || null;
  }

  /**
   * Get all checkins for a specific rider across all control points
   */
  getRiderAllCheckins(riderId: string): any[] {
    return this.eventCheckins.filter(checkin => checkin.riderId === riderId)
      .sort((a, b) => new Date(a.checkinTime).getTime() - new Date(b.checkinTime).getTime());
  }

  /**
   * Get the last checkin for a rider
   */
  getLastCheckin(riderId: string): any | null {
    const checkins = this.getRiderAllCheckins(riderId);
    return checkins.length > 0 ? checkins[checkins.length - 1] : null;
  }

  /**
   * Format checkin time
   */
  formatCheckinTime(checkinTime: string): string {
    const date = new Date(checkinTime);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  }

  /**
   * Get time elapsed since checkin
   */
  getTimeSinceCheckin(checkinTime: string): string {
    const now = new Date();
    const checkin = new Date(checkinTime);
    const diff = now.getTime() - checkin.getTime();
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ago`;
    }
    return `${minutes}m ago`;
  }

  /**
   * Get rider progress (number of control points completed)
   */
  getRiderProgress(riderId: string): { completed: number; total: number; percentage: number } {
    const totalControls = this.selectedEvent?.controlPoints?.length || 0;
    const completedControls = this.getRiderAllCheckins(riderId).length;
    
    return {
      completed: completedControls,
      total: totalControls,
      percentage: totalControls > 0 ? (completedControls / totalControls) * 100 : 0
    };
  }
}