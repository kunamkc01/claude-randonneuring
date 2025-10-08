// ============================================
// rider-management-dialog.component.ts
// ============================================
import { Component, Inject, OnInit, OnDestroy } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { MatSnackBar } from '@angular/material/snack-bar';
import { EventService } from '../../services/event.service';
import { RiderService } from '../../services/rider.service';
import { Rider } from '@/models';
import { EventRider } from '@/models';


@Component({
  selector: 'app-rider-management-dialog',
  templateUrl: './rider-management-dialog.component.html',
  styleUrls: ['./rider-management-dialog.component.scss']
})
export class RiderManagementDialogComponent implements OnInit, OnDestroy {
  riders: Rider[] = [];
  eventRiders: EventRider[] = [];
  availableRiders: Rider[] = [];
  searchTerm = '';
  selectedRiders: string[] = [];
  loading = true;
  saving = false;
  
  private destroy$ = new Subject<void>();

  constructor(
    public dialogRef: MatDialogRef<RiderManagementDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { eventId: string },
    private eventService: EventService,
    private riderService: RiderService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadRiders();
    this.loadEventRiders();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadRiders(): void {
    this.riderService.getRiders()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (riders) => {
          this.riders = riders;
          this.updateAvailableRiders();
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading riders:', error);
          this.snackBar.open('Error loading riders', 'Close', { duration: 3000 });
          this.loading = false;
        }
      });
  }

  loadEventRiders(): void {
    this.eventService.getEventRiders(this.data.eventId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (riders) => {
          this.eventRiders = riders;
          this.updateAvailableRiders();
        },
        error: (error) => {
          console.error('Error loading event riders:', error);
        }
      });
  }

  updateAvailableRiders(): void {
    console.log(this.eventRiders);
    console.log(this.riders);
    const eventRiderIds = this.eventRiders.map(r => r.riderId);
    console.log(eventRiderIds);
    this.availableRiders = this.riders.filter(r => !eventRiderIds.includes(r.id));
    console.log(this.availableRiders)
  }

  get filteredRiders(): Rider[] {
    if (!this.searchTerm) {
      return this.availableRiders;
    }
    
    const term = this.searchTerm.toLowerCase();
    return this.availableRiders.filter(rider =>
      rider.firstName.toLowerCase().includes(term) ||
      rider.email?.toLowerCase().includes(term) ||
      rider.riderNumber?.toLowerCase().includes(term)
    );
  }

  toggleRiderSelection(riderId: string): void {
    const index = this.selectedRiders.indexOf(riderId);
    if (index > -1) {
      this.selectedRiders.splice(index, 1);
    } else {
      this.selectedRiders.push(riderId);
    }
  }

  isSelected(riderId: string): boolean {
    return this.selectedRiders.includes(riderId);
  }

  selectAll(): void {
    this.selectedRiders = this.filteredRiders.map(r => r.id);
  }

  deselectAll(): void {
    this.selectedRiders = [];
  }

  addSelectedRiders(): void {
    if (this.selectedRiders.length === 0) {
      this.snackBar.open('Please select at least one rider', 'Close', { duration: 3000 });
      return;
    }

    this.saving = true;
    this.eventService.bulkAddRiders(this.data.eventId, this.selectedRiders)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snackBar.open(
            `${this.selectedRiders.length} rider(s) added successfully`,
            'Close',
            { duration: 3000 }
          );
          this.dialogRef.close(true);
        },
        error: (error) => {
          console.error('Error adding riders:', error);
          this.snackBar.open('Error adding riders', 'Close', { duration: 3000 });
          this.saving = false;
        }
      });
  }

  close(): void {
    this.dialogRef.close();
  }
}
