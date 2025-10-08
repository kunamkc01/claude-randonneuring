import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { UserService } from '../../services/user.service';
import { lastValueFrom } from 'rxjs';

@Component({
  selector: 'app-rider-details-dialog',
  templateUrl: './rider-details-dialog.component.html',
  styleUrls: ['./rider-details-dialog.component.scss']
})
export class RiderDetailsDialogComponent implements OnInit {
  rider: any = null;
  loading = true;

  constructor(
    public dialogRef: MatDialogRef<RiderDetailsDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { rider: any },
    private userService: UserService,
    private snackBar: MatSnackBar
  ) {}

  async ngOnInit() {
    // If we have full rider data, use it
    if (this.data.rider) {
      this.rider = this.data.rider;
      this.loading = false;
    }
  }

  close() {
    this.dialogRef.close();
  }

  copyToClipboard(text: string, label: string) {
    navigator.clipboard.writeText(text).then(() => {
      this.snackBar.open(`${label} copied to clipboard`, 'Close', { duration: 2000 });
    });
  }
}