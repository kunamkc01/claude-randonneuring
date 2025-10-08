// ============================================
// manage-team-dialog.component.ts
// ============================================
import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ClubService } from '../../services/club.service';
import { UserService } from '../../services/user.service';
import { lastValueFrom } from 'rxjs';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}

@Component({
  selector: 'app-manage-team-dialog',
  templateUrl: './manage-team-dialog.component.html',
  styleUrls: ['./manage-team-dialog.component.scss']
})
export class ManageTeamDialogComponent implements OnInit {
  users: User[] = [];
  currentMembers: User[] = [];
  availableUsers: User[] = [];
  searchTerm = '';
  selectedUsers: string[] = [];
  loading = true;
  saving = false;

  constructor(
    public dialogRef: MatDialogRef<ManageTeamDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { 
      clubId: string, 
      type: 'admin' | 'volunteer',
      currentMembers: User[]
    },
    private clubService: ClubService,
    private userService: UserService,
    private snackBar: MatSnackBar
  ) {
    this.currentMembers = data.currentMembers || [];
  }

  async ngOnInit() {
    await this.loadUsers();
  }

  async loadUsers() {
    try {
      this.users = await lastValueFrom(this.userService.getUsers());
      this.updateAvailableUsers();
      this.loading = false;
    } catch (error) {
      console.error('Error loading users:', error);
      this.snackBar.open('Error loading users', 'Close', { duration: 3000 });
      this.loading = false;
    }
  }

  updateAvailableUsers() {
    const currentMemberIds = this.currentMembers.map(m => m.id);
    this.availableUsers = this.users.filter(u => !currentMemberIds.includes(u.id));
  }

  get filteredUsers(): User[] {
    if (!this.searchTerm) {
      return this.availableUsers;
    }
    
    const term = this.searchTerm.toLowerCase();
    return this.availableUsers.filter(user =>
      user.firstName.toLowerCase().includes(term) ||
      user.lastName.toLowerCase().includes(term) ||
      user.email.toLowerCase().includes(term)
    );
  }

  toggleUserSelection(userId: string) {
    const index = this.selectedUsers.indexOf(userId);
    if (index > -1) {
      this.selectedUsers.splice(index, 1);
    } else {
      this.selectedUsers.push(userId);
    }
  }

  isSelected(userId: string): boolean {
    return this.selectedUsers.includes(userId);
  }

  selectAll() {
    this.selectedUsers = this.filteredUsers.map(u => u.id);
  }

  deselectAll() {
    this.selectedUsers = [];
  }

  async addSelectedUsers() {
    if (this.selectedUsers.length === 0) {
      this.snackBar.open('Please select at least one user', 'Close', { duration: 3000 });
      return;
    }

    this.saving = true;
    try {
      if (this.data.type === 'admin') {
              console.log(this.selectedUsers);
        await lastValueFrom(this.clubService.addAdmins(this.data.clubId, this.selectedUsers));
      } else {
        await lastValueFrom(this.clubService.addVolunteers(this.data.clubId, this.selectedUsers));
      }

      this.snackBar.open(
        `${this.selectedUsers.length} ${this.data.type}(s) added successfully`,
        'Close',
        { duration: 3000 }
      );
      this.dialogRef.close(true);
    } catch (error) {
      console.error(`Error adding ${this.data.type}s:`, error);
      this.snackBar.open(`Error adding ${this.data.type}s`, 'Close', { duration: 3000 });
      this.saving = false;
    }
  }

  close() {
    this.dialogRef.close();
  }

  get title(): string {
    return this.data.type === 'admin' ? 'Add Administrators' : 'Add Volunteers';
  }
}
