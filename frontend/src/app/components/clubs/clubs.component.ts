// frontend/src/app/components/clubs/clubs.component.ts
import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { ClubService } from '../../services/club.service';
import { AuthService } from '../../services/auth.service';
import { environment } from '@/environments';

@Component({
  selector: 'app-clubs',
  templateUrl: './clubs.component.html',
  styleUrls: ['./clubs.component.scss']
})
export class ClubsComponent implements OnInit {
  clubs: any[] = [];
  loading = true;
  isGlobalAdmin = false;
  displayedColumns = ['logo', 'name', 'location', 'admins', 'volunteers', 'actions'];

  constructor(
    private clubService: ClubService,
    private authService: AuthService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.isGlobalAdmin = this.authService.isGlobalAdmin();
    this.loadClubs();
  }

  loadClubs(): void {
    this.loading = true;
    this.clubService.getClubs().subscribe({
      next: (clubs) => {
        this.clubs = clubs;
        this.loading = false;
      },
      error: (error) => {
        this.snackBar.open('Error loading clubs', 'Close', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  viewClub(club: any): void {
    this.router.navigate(['/clubs', club.id]);
  }

  deleteClub(club: any): void {
    if (confirm(`Are you sure you want to delete ${club.name}?`)) {
      this.clubService.deleteClub(club.id).subscribe({
        next: () => {
          this.snackBar.open('Club deleted successfully', 'Close', { duration: 3000 });
          this.loadClubs();
        },
        error: (error) => {
          this.snackBar.open('Error deleting club', 'Close', { duration: 3000 });
        }
      });
    }
  }
  
  getLogoUrl(club:any): string {
    return environment.uploadUrl+club.logo;
  }

  openCreateDialog(): void {
     this.router.navigate(['/clubs', 'new']);
    // TODO: Implement create club dialog
    //this.snackBar.open('Create club dialog coming soon', 'Close', { duration: 3000 });
  }
}