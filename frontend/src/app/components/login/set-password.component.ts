//set-password.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-set-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="login-wrapper">
      <div class="login-card">
        <h2>Establece tu contraseña</h2>
        <form [formGroup]="form" (ngSubmit)="submit()" class="login-form">
          <div class="form-group">
            <label>Nueva contraseña</label>
            <input type="password" class="form-control" formControlName="password" placeholder="Mínimo 6 caracteres">
          </div>
          <button type="submit" class="btn-submit" [disabled]="form.invalid || loading">
            {{ loading ? 'Guardando...' : 'Guardar contraseña' }}
          </button>
          <div class="alert-error" *ngIf="errorMsg">{{ errorMsg }}</div>
        </form>
      </div>
    </div>
  `
})
export class SetPasswordComponent {
  form: FormGroup;
  loading = false;
  errorMsg = '';

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {
    this.form = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const token = sessionStorage.getItem('tokenSetPassword');
    if (!token) { this.router.navigate(['/login']); return; }

    this.loading = true;
    this.auth.setPasswordInicial(token, this.form.value.password).subscribe({
      next: () => {
        this.loading = false;
        sessionStorage.removeItem('tokenSetPassword');
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.msg || 'Error guardando contraseña';
      }
    });
  }
}