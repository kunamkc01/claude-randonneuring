
import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { ClubService } from '../../services/club.service';
import { AuthService } from '../../services/auth.service';
import { Club, ClubCreate, ClubUpdate, User } from '../../models';
import { environment } from '@/environments';
import { ManageTeamDialogComponent } from './manage-team-dialog.component';

@Component({
  selector: 'app-club-detail',
  templateUrl: './club-detail.component.html',
  styleUrls: ['./club-detail.component.scss']
})
export class ClubDetailComponent implements OnInit, OnDestroy {

  clubId: string | null = null;
  club: Club | null = null;
  clubForm: FormGroup;
  isEditMode = false;
  isCreateMode = false;
  loading = true;
  saving = false;
  isGlobalAdmin = false;
  
  logoFile: File | null = null;
  logoPreview: string | null = null;
  
  admins: any[] = [];
  volunteers: any[] = [];
  
  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder,
    private clubService: ClubService,
    private authService: AuthService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {
    this.clubForm = this.fb.group({
      name: ['', Validators.required],
      description: [''],
      slogan: [''],
      location: ['']
    });
  }

  ngOnInit(): void {
    this.isGlobalAdmin = this.authService.isGlobalAdmin();
    
    this.route.paramMap
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        this.clubId = params.get('id');
        
        if (this.clubId === 'new') {
          this.isCreateMode = true;
          this.isEditMode = true;
          this.loading = false;
        } else if (this.clubId) {
          this.loadClub(this.clubId);
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadClub(id: string): void {
    this.loading = true;
    
    this.clubService.getClub(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (club) => {
          this.club = club;
          this.admins = club.admins || [];
          this.volunteers = club.volunteers || [];
          
          this.clubForm.patchValue({
            name: club.name,
            description: club.description,
            slogan: club.slogan,
            location: club.location
          });
          
          if (club.logo) {
            console.log((environment.uploadUrl)+club.logo);
            this.logoPreview = environment.uploadUrl+club.logo;
          }
          
          if (!this.isEditMode) {
            this.clubForm.disable();
          }
          
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading club:', error);
          this.snackBar.open('Error loading club details', 'Close', { duration: 3000 });
          this.loading = false;
        }
      });
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.logoFile = file;
      
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.logoPreview = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  removeLogo(): void {
    this.logoFile = null;
    this.logoPreview = null;
  }

  toggleEditMode(): void {
    this.isEditMode = !this.isEditMode;
    
    if (this.isEditMode) {
      this.clubForm.enable();
    } else {
      this.clubForm.disable();
      // Reset form to original values
      if (this.club) {
        this.clubForm.patchValue({
          name: this.club.name,
          description: this.club.description,
          slogan: this.club.slogan,
          location: this.club.location
        });
        this.logoPreview = this.club.logo || null;
        this.logoFile = null;
      }
    }
  }

  saveClub(): void {
    if (this.clubForm.invalid) {
      this.snackBar.open('Please fill in all required fields', 'Close', { duration: 3000 });
      return;
    }

    this.saving = true;
    const formData = new FormData();
    
    formData.append('name', this.clubForm.value.name);
    
    if (this.clubForm.value.description) {
      formData.append('description', this.clubForm.value.description);
    }
    if (this.clubForm.value.slogan) {
      formData.append('slogan', this.clubForm.value.slogan);
    }
    if (this.clubForm.value.location) {
      formData.append('location', this.clubForm.value.location);
    }
    if (this.logoFile) {
      formData.append('logo', this.logoFile);
    }

    if (this.isCreateMode) {
      this.createClub(formData);
    } else if (this.clubId) {
      this.updateClub(this.clubId, formData);
    }
  }

  createClub(formData: FormData): void {
    this.clubService.createClub(formData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (club) => {
          this.snackBar.open('Club created successfully', 'Close', { duration: 3000 });
          this.router.navigate(['/clubs']);
        },
        error: (error) => {
          console.error('Error creating club:', error);
          this.snackBar.open('Error creating club', 'Close', { duration: 3000 });
          this.saving = false;
        }
      });
  }

  updateClub(id: string, formData: FormData): void {
    this.clubService.updateClub(id, formData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (club) => {
          this.club = club;
          this.snackBar.open('Club updated successfully', 'Close', { duration: 3000 });
          this.isEditMode = false;
          this.clubForm.disable();
          this.saving = false;
          this.loadClub(id);
        },
        error: (error) => {
          console.error('Error updating club:', error);
          this.snackBar.open('Error updating club', 'Close', { duration: 3000 });
          this.saving = false;
        }
      });
  }

  deleteClub(): void {
    if (!this.clubId || !this.club) return;

    const confirmed = confirm(`Are you sure you want to delete ${this.club.name}?`);
    if (!confirmed) return;

    this.clubService.deleteClub(this.clubId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snackBar.open('Club deleted successfully', 'Close', { duration: 3000 });
          this.router.navigate(['/clubs']);
        },
        error: (error) => {
          console.error('Error deleting club:', error);
          this.snackBar.open('Error deleting club', 'Close', { duration: 3000 });
        }
      });
  }

  goBack(): void {
    this.router.navigate(['/clubs']);
  }
  

// Add methods:
openManageAdmins() {
  const dialogRef = this.dialog.open(ManageTeamDialogComponent, {
    width: '800px',
    data: { 
      clubId: this.clubId,
      type: 'admin',
      currentMembers: this.admins
    }
  });

  dialogRef.afterClosed().subscribe(async result => {
    if (result && this.clubId) {
      this.loadClub(this.clubId);
    }
  });
}

openManageVolunteers() {
  const dialogRef = this.dialog.open(ManageTeamDialogComponent, {
    width: '800px',
    data: { 
      clubId: this.clubId,
      type: 'volunteer',
      currentMembers: this.volunteers
    }
  });

  dialogRef.afterClosed().subscribe(async result => {
    if (result && this.clubId) {
      this.loadClub(this.clubId);
    }
  });
}

removeAdmin(adminId: string) {
  const confirmed = confirm('Are you sure you want to remove this administrator?');
  if (!confirmed) return;

  this.clubService.removeAdmin(this.clubId!, adminId)
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: () => {
        this.snackBar.open('Administrator removed successfully', 'Close', { duration: 3000 });
        this.loadClub(this.clubId!);
      },
      error: (error) => {
        console.error('Error removing admin:', error);
        this.snackBar.open('Error removing administrator', 'Close', { duration: 3000 });
      }
    })
  }

  removeVolunteer(volunteerId: string) {
    const confirmed = confirm('Are you sure you want to remove this volunteer?');
    if (!confirmed) return;

    this.clubService.removeVolunteer(this.clubId!, volunteerId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snackBar.open('Volunteer removed successfully', 'Close', { duration: 3000 });
          this.loadClub(this.clubId!);
      },  
      error: (error) => {
        console.error('Error removing volunteer:', error);
        this.snackBar.open('Error removing volunteer', 'Close', { duration: 3000 });
      }
    });
  }
}


