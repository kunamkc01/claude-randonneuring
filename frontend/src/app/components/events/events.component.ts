// frontend/src/app/components/events/events.component.ts
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { EventService } from '../../services/event.service';
import { AuthService } from '../../services/auth.service';
import { Event } from '../../models';
import { environment } from '@/environments';


@Component({
  selector: 'app-events',
  templateUrl: './events.component.html',
  styleUrls: ['./events.component.scss']
})
export class EventsComponent implements OnInit {
  events: Event[] = [];
  loading = true;
  canCreateEvent = false;

  constructor(
    private eventService: EventService,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.canCreateEvent = this.authService.isGlobalAdmin() || !this.authService.isRider();
    this.loadEvents();
  }

  loadEvents(): void {
    this.loading = true;
    this.eventService.getEvents().subscribe({
      next: (events) => {
        this.events = events;
        this.loading = false;
      },
      error: (error) => {
        this.snackBar.open('Error loading events', 'Close', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  viewEvent(event: Event): void {
    this.router.navigate(['/events', event.id]);
  }

  createEvent(): void {
    this.router.navigate(['/events', 'new']);
  }

  getEventStatus(event: Event): string {
    const now = new Date();
    const startTime = new Date(event.startTime);
    const endTime = new Date(startTime.getTime() + event.timeLimit * 60000);

    if (now < startTime) return 'upcoming';
    if (now >= startTime && now <= endTime) return 'ongoing';
    return 'completed';
  }
   getPictureUrl(event:any): string {
    console.log(environment.uploadUrl+event.picture);
      return environment.uploadUrl+event.picture;
    }
}

