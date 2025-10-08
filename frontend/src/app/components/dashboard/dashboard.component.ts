// frontend/src/app/components/dashboard/dashboard.component.ts
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ClubService } from '../../services/club.service';
import { EventService } from '../../services/event.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  currentUser: any;
  isGlobalAdmin = false;
  clubs: any[] = [];
  upcomingEvents: any[] = [];
  loading = true;

  constructor(
    public authService: AuthService,
    private clubService: ClubService,
    private eventService: EventService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.isGlobalAdmin = this.authService.isGlobalAdmin();
    this.loadData();
  }

  loadData(): void {
    this.clubService.getClubs().subscribe({
      next: (clubs) => {
        this.clubs = clubs;
        this.loadUpcomingEvents();
      },
      error: (error) => {
        console.error('Error loading clubs:', error);
        this.loading = false;
      }
    });
  }

  loadUpcomingEvents(): void {
    this.eventService.getEvents().subscribe({
      next: (events) => {
        this.upcomingEvents = events
          .filter(e => new Date(e.startTime) > new Date())
          .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
          .slice(0, 5);
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading events:', error);
        this.loading = false;
      }
    });
  }

  logout(): void {
    this.authService.logout();
  }

  navigateToClubs(): void {
    this.router.navigate(['/clubs']);
  }

  navigateToEvents(): void {
    this.router.navigate(['/events']);
  }

  navigateToRiders(): void {
    this.router.navigate(['/riders']);
  }

  navigateToCheckin(): void {
    this.router.navigate(['/checkin']);
  }
}