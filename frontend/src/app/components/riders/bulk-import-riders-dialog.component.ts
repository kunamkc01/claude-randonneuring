// ============================================
// bulk-import-riders-dialog.component.ts
// ============================================
import { Component } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RiderService } from '../../services/rider.service';
import { lastValueFrom } from 'rxjs';

@Component({
  selector: 'app-bulk-import-riders-dialog',
  templateUrl: './bulk-import-riders-dialog.component.html',
  styleUrls: ['./bulk-import-riders-dialog.component.scss']
})
export class BulkImportRidersDialogComponent {
  csvFile: File | null = null;
  importing = false;
  importResults: any = null;

  constructor(
    public dialogRef: MatDialogRef<BulkImportRidersDialogComponent>,
    private riderService: RiderService,
    private snackBar: MatSnackBar
  ) {}

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file && (file.type === 'text/csv' || file.name.endsWith('.csv'))) {
      this.csvFile = file;
      this.importResults = null;
    } else {
      this.snackBar.open('Please select a CSV file', 'Close', { duration: 3000 });
    }
  }

  async importRiders() {
    if (!this.csvFile) {
      this.snackBar.open('Please select a file', 'Close', { duration: 3000 });
      return;
    }

    this.importing = true;
    const formData = new FormData();
    formData.append('file', this.csvFile);

    try {
      this.importResults = await lastValueFrom(
        this.riderService.bulkImportRiders(formData)
      );
      this.snackBar.open('Import completed', 'Close', { duration: 3000 });
    } catch (error) {
      console.error('Error importing riders:', error);
      this.snackBar.open('Error importing riders', 'Close', { duration: 3000 });
      this.importing = false;
    }
  }

  downloadTemplate() {
    const csvContent = 'riderNumber,firstName,lastName,phone,email,pin,emergencyContact,emergencyPhone\n' +
                       'R001,John,Doe,555-1234,john@example.com,1234,Jane Doe,555-5678\n';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'riders-template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  }

  close() {
    this.dialogRef.close(this.importResults);
  }
}