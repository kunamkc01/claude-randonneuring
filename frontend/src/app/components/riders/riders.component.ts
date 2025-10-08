// frontend/src/app/components/riders/riders.component.ts
import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RiderService } from '../../services/rider.service';
import { Rider } from '../../models';
import { CreateRiderDialogComponent } from './create-rider-dialog.component';
import { EditRiderDialogComponent } from './edit-rider-dialog.component';
import { BulkImportRidersDialogComponent } from './bulk-import-riders-dialog.component';


@Component({
  selector: 'app-riders',
  templateUrl: './riders.component.html',
  styleUrls: ['./riders.component.scss']
})
export class RidersComponent implements OnInit {
  riders: Rider[] = [];
  displayedColumns = ['riderNumber', 'name', 'phone', 'email', 'actions'];
  loading = true;

  constructor(
    private riderService: RiderService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadRiders();
  }

  loadRiders(): void {
    this.loading = true;
    this.riderService.getRiders().subscribe({
      next: (riders) => {
        this.riders = riders;
        this.loading = false;
      },
      error: (error) => {
        this.snackBar.open('Error loading riders', 'Close', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  deleteRider(rider: Rider): void {
    const confirmed = confirm(`Delete rider ${rider.riderNumber}?`);
    if (!confirmed) return;

    this.riderService.deleteRider(rider.id).subscribe({
      next: () => {
        this.snackBar.open('Rider deleted successfully', 'Close', { duration: 3000 });
        this.loadRiders();
      },
      error: (error) => {
        this.snackBar.open('Error deleting rider', 'Close', { duration: 3000 });
      }
    });
  }

  resetPin(rider: Rider): void {
    this.riderService.resetPin(rider.id).subscribe({
      next: () => {
        this.snackBar.open('PIN reset successfully', 'Close', { duration: 3000 });
      },
      error: (error) => {
        this.snackBar.open('Error resetting PIN', 'Close', { duration: 3000 });
      }
    });
  }
  createRider(): void {
    const dialogRef = this.dialog.open(CreateRiderDialogComponent, {
      width: '700px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadRiders();
      }
    });
  }

  editRider(rider: Rider): void {
    const dialogRef = this.dialog.open(EditRiderDialogComponent, {
      width: '700px',
      data: { rider }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadRiders();
      }
    });
  }

  bulkImport(): void {
    const dialogRef = this.dialog.open(BulkImportRidersDialogComponent, {
      width: '600px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadRiders();
      }
    });
  }
}

