// ============================================
// create-rider-dialog.component.ts
// ============================================
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RiderService } from '../../services/rider.service';
import { lastValueFrom } from 'rxjs';

@Component({
  selector: 'app-create-rider-dialog',
  templateUrl: './create-rider-dialog.component.html',
  styleUrls: ['./create-rider-dialog.component.scss']
})
export class CreateRiderDialogComponent {
  riderForm: FormGroup;
  saving = false;
  hidePin = true;

  constructor(
    public dialogRef: MatDialogRef<CreateRiderDialogComponent>,
    private fb: FormBuilder,
    private riderService: RiderService,
    private snackBar: MatSnackBar
  ) {
    this.riderForm = this.fb.group({
      riderNumber: ['', Validators.required],
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      phone: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      pin: ['', [Validators.required, Validators.minLength(4)]],
      emergencyContact: [''],
      emergencyPhone: [''],
      address: [''],
      dateOfBirth: [''],
      medicalInfo: ['']
    });
  }

  generateRiderNumber() {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.riderForm.patchValue({ riderNumber: `R${timestamp}${random}` });
  }

  generatePin() {
    const pin = Math.floor(1000 + Math.random() * 9000).toString();
    this.riderForm.patchValue({ pin });
  }

  async save() {
    if (this.riderForm.invalid) {
      this.snackBar.open('Please fill in all required fields', 'Close', { duration: 3000 });
      return;
    }

    this.saving = true;
    try {
      const rider = await lastValueFrom(this.riderService.createRider(this.riderForm.value));
      this.snackBar.open('Rider created successfully', 'Close', { duration: 3000 });
      this.dialogRef.close(rider);
    } catch (error) {
      console.error('Error creating rider:', error);
      this.snackBar.open('Error creating rider', 'Close', { duration: 3000 });
      this.saving = false;
    }
  }

  close() {
    this.dialogRef.close();
  }
}