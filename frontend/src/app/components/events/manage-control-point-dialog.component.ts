// ============================================
// manage-control-point-dialog.component.ts
// ============================================
import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { EventService } from '../../services/event.service';
import { lastValueFrom } from 'rxjs';

@Component({
  selector: 'app-manage-control-point-dialog',
  templateUrl: './manage-control-point-dialog.component.html',
  styleUrls: ['./manage-control-point-dialog.component.scss']
})
export class ManageControlPointDialogComponent implements OnInit {
  controlPointForm: FormGroup;
  saving = false;
  isEditMode = false;

  controlPointTypes = [
    { value: 'start', label: 'Start Point' },
    { value: 'control', label: 'Control Point' },
    { value: 'finish', label: 'Finish Point' }
  ];

  constructor(
    public dialogRef: MatDialogRef<ManageControlPointDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { 
      eventId: string,
      controlPoint?: any,
      existingSequences?: number[]
    },
    private fb: FormBuilder,
    private eventService: EventService,
    private snackBar: MatSnackBar
  ) {
    this.isEditMode = !!data.controlPoint;
    
    this.controlPointForm = this.fb.group({
      name: ['', Validators.required],
      type: ['control', Validators.required],
      sequence: [1, [Validators.required, Validators.min(1)]],
      latitude: ['', [Validators.required, Validators.min(-90), Validators.max(90)]],
      longitude: ['', [Validators.required, Validators.min(-180), Validators.max(180)]],
      distanceFromStart: [0, [Validators.required, Validators.min(0)]]
    });
  }

  ngOnInit() {
    if (this.isEditMode && this.data.controlPoint) {
      this.controlPointForm.patchValue({
        name: this.data.controlPoint.name,
        type: this.data.controlPoint.type,
        sequence: this.data.controlPoint.sequence,
        latitude: this.data.controlPoint.latitude,
        longitude: this.data.controlPoint.longitude,
        distanceFromStart: this.data.controlPoint.distanceFromStart || 0
      });
    } else {
      // Set next sequence number
      if (this.data.existingSequences && this.data.existingSequences.length > 0) {
        const maxSequence = Math.max(...this.data.existingSequences);
        this.controlPointForm.patchValue({ sequence: maxSequence + 1 });
      }
    }
  }

  async save() {
    if (this.controlPointForm.invalid) {
      this.snackBar.open('Please fill in all required fields', 'Close', { duration: 3000 });
      return;
    }

    this.saving = true;
    const formData = this.controlPointForm.value;

    try {
      if (this.isEditMode) {
        await lastValueFrom(
          this.eventService.updateControlPoint(
            this.data.eventId,
            this.data.controlPoint.id,
            formData
          )
        );
        this.snackBar.open('Control point updated successfully', 'Close', { duration: 3000 });
      } else {
        await lastValueFrom(
          this.eventService.addControlPoint(this.data.eventId, formData)
        );
        this.snackBar.open('Control point added successfully', 'Close', { duration: 3000 });
      }
      this.dialogRef.close(true);
    } catch (error) {
      console.error('Error saving control point:', error);
      this.snackBar.open('Error saving control point', 'Close', { duration: 3000 });
      this.saving = false;
    }
  }

  // Helper to get current location
  getCurrentLocation() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.controlPointForm.patchValue({
            latitude: position.coords.latitude.toFixed(6),
            longitude: position.coords.longitude.toFixed(6)
          });
          this.snackBar.open('Location captured', 'Close', { duration: 2000 });
        },
        (error) => {
          this.snackBar.open('Unable to get location', 'Close', { duration: 3000 });
        }
      );
    } else {
      this.snackBar.open('Geolocation not supported', 'Close', { duration: 3000 });
    }
  }

  close() {
    this.dialogRef.close();
  }

  get title(): string {
    return this.isEditMode ? 'Edit Control Point' : 'Add Control Point';
  }
}