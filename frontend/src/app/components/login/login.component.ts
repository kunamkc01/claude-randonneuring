// frontend/src/app/components/login/login.component.ts
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  riderLoginForm: FormGroup;
  isRiderLogin = false;
  loading = false;
  returnUrl = '/dashboard';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private snackBar: MatSnackBar
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });

    this.riderLoginForm = this.fb.group({
      riderNumber: ['', Validators.required],
      pin: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]]
    });
  }

  ngOnInit(): void {
    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/dashboard';
  }

  toggleLoginMode(): void {
    this.isRiderLogin = !this.isRiderLogin;
  }

  login(): void {
    if (this.loginForm.invalid) {
      return;
    }

    this.loading = true;
    const { email, password } = this.loginForm.value;

    this.authService.login(email, password).subscribe({
      next: () => {
        this.router.navigate([this.returnUrl]);
      },
      error: (error) => {
        this.snackBar.open(error.error?.message || 'Login failed', 'Close', {
          duration: 3000,
          panelClass: ['error-snackbar']
        });
        this.loading = false;
      }
    });
  }

  riderLogin(): void {
    if (this.riderLoginForm.invalid) {
      return;
    }

    this.loading = true;
    const { riderNumber, pin } = this.riderLoginForm.value;

    this.authService.riderLogin(riderNumber, pin).subscribe({
      next: () => {
        this.router.navigate(['/rider-dashboard']);
      },
      error: (error) => {
        this.snackBar.open(error.error?.message || 'Login failed', 'Close', {
          duration: 3000,
          panelClass: ['error-snackbar']
        });
        this.loading = false;
      }
    });
  }

  requestPin(): void {
    // TODO: Implement PIN request dialog
    this.snackBar.open('PIN request feature coming soon', 'Close', { duration: 3000 });
  }
}