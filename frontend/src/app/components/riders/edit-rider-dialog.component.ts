// ============================================
// edit-rider-dialog.component.ts
// ============================================
import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RiderService } from '../../services/rider.service';
import { lastValueFrom } from 'rxjs';

@Component({
  selector: 'app-edit-rider-dialog',
  templateUrl: './edit-rider-dialog.component.html',
  styleUrls: ['./edit-rider-dialog.component.scss']
})
export class EditRiderDialogComponent implements OnInit {
  riderForm: FormGroup;
  saving = false;

  constructor(
    public dialogRef: MatDialogRef<EditRiderDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { rider: any },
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
      emergencyContact: [''],
      emergencyPhone: [''],
      address: [''],
      dateOfBirth: [''],
      medicalInfo: ['']
    });
  }

  ngOnInit() {
    if (this.data.rider) {
      this.riderForm.patchValue({
        riderNumber: this.data.rider.riderNumber,
        firstName: this.data.rider.firstName,
        lastName: this.data.rider.lastName,
        phone: this.data.rider.phone,
        email: this.data.rider.email,
        emergencyContact: this.data.rider.emergencyContact,
        emergencyPhone: this.data.rider.emergencyPhone,
        address: this.data.rider.address,
        dateOfBirth: this.data.rider.dateOfBirth,
        medicalInfo: this.data.rider.medicalInfo
      });
    }
  }

  async save() {
    if (this.riderForm.invalid) {
      this.snackBar.open('Please fill in all required fields', 'Close', { duration: 3000 });
      return;
    }

    this.saving = true;
    try {
      const rider = await lastValueFrom(
        this.riderService.updateRider(this.data.rider.id, this.riderForm.value)
      );
      this.snackBar.open('Rider updated successfully', 'Close', { duration: 3000 });
      this.dialogRef.close(rider);
    } catch (error) {
      console.error('Error updating rider:', error);
      this.snackBar.open('Error updating rider', 'Close', { duration: 3000 });
      this.saving = false;
    }
  }

  close() {
    this.dialogRef.close();
  }
}
