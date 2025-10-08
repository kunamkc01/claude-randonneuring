import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { EventService } from '../../services/event.service';
import { UserService } from '../../services/user.service';
import { lastValueFrom } from 'rxjs';

@Component({
  selector: 'app-assign-volunteers-dialog',
  templateUrl: './assign-volunteers-dialog.component.html',
  styleUrls: ['./assign-volunteers-dialog.component.scss']
})
export class AssignVolunteersDialogComponent implements OnInit {
  volunteers: any[] = [];
  assignedVolunteers: any[] = [];
  availableVolunteers: any[] = [];
  searchTerm = '';
  selectedVolunteers: string[] = [];
  loading = true;
  saving = false;

  constructor(
    public dialogRef: MatDialogRef<AssignVolunteersDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { 
      eventId: string,
      controlPointId: string,
      controlPointName: string,
      assignedVolunteers: any[]
    },
    private eventService: EventService,
    private userService: UserService,
    private snackBar: MatSnackBar
  ) {
    this.assignedVolunteers = data.assignedVolunteers || [];
  }

  async ngOnInit() {
    await this.loadVolunteers();
  }

  async loadVolunteers() {
    try {
      // Get all volunteers (you might want to filter by club)
      this.volunteers = await lastValueFrom(this.userService.getUsers());
      this.updateAvailableVolunteers();
      this.loading = false;
    } catch (error) {
      console.error('Error loading volunteers:', error);
      this.snackBar.open('Error loading volunteers', 'Close', { duration: 3000 });
      this.loading = false;
    }
  }

  updateAvailableVolunteers() {
    const assignedIds = this.assignedVolunteers.map(v => v.id);
    this.availableVolunteers = this.volunteers.filter(v => !assignedIds.includes(v.id));
  }

  get filteredVolunteers() {
    if (!this.searchTerm) {
      return this.availableVolunteers;
    }
    
    const term = this.searchTerm.toLowerCase();
    return this.availableVolunteers.filter(v =>
      v.firstName.toLowerCase().includes(term) ||
      v.lastName.toLowerCase().includes(term) ||
      v.email.toLowerCase().includes(term)
    );
  }

  toggleSelection(volunteerId: string) {
    const index = this.selectedVolunteers.indexOf(volunteerId);
    if (index > -1) {
      this.selectedVolunteers.splice(index, 1);
    } else {
      this.selectedVolunteers.push(volunteerId);
    }
  }

  isSelected(volunteerId: string): boolean {
    return this.selectedVolunteers.includes(volunteerId);
  }

  selectAll() {
    this.selectedVolunteers = this.filteredVolunteers.map(v => v.id);
  }

  deselectAll() {
    this.selectedVolunteers = [];
  }

  async assignVolunteers() {
    if (this.selectedVolunteers.length === 0) {
      this.snackBar.open('Please select at least one volunteer', 'Close', { duration: 3000 });
      return;
    }

    this.saving = true;
    try {
      for (const volunteerId of this.selectedVolunteers) {
        await lastValueFrom(
          this.eventService.assignVolunteer(
            this.data.eventId,
            this.data.controlPointId,
            volunteerId
          )
        );
      }
      
      this.snackBar.open(
        `${this.selectedVolunteers.length} volunteer(s) assigned successfully`,
        'Close',
        { duration: 3000 }
      );
      this.dialogRef.close(true);
    } catch (error) {
      console.error('Error assigning volunteers:', error);
      this.snackBar.open('Error assigning volunteers', 'Close', { duration: 3000 });
      this.saving = false;
    }
  }

  close() {
    this.dialogRef.close();
  }
}