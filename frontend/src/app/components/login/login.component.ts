//login.component.ts
import { Component, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
  AbstractControl,
  ValidationErrors
} from '@angular/forms';
import {
  SocialAuthService,
  SocialUser,
  GoogleSigninButtonModule
} from '@abacritt/angularx-social-login';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, RouterLink, GoogleSigninButtonModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit {

  // 🎯 Tabs: 'login' | 'registro'
modo: 'login' | 'registro' | 'codigo' = 'login';

  loginForm: FormGroup;
  registroForm: FormGroup;
  codigoForm!: FormGroup;


  showPassword = false;
  showPasswordRegistro = false;
  loading = false;
  errorMsg = '';
  successMsg = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private socialAuthService: SocialAuthService
  ) {
    // Formulario de login
    this.loginForm = this.fb.group({
      usuario: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(4)]]
    });

    // Formulario de código
    this.codigoForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      codigo: ['', [Validators.required, Validators.minLength(8)]]
    });

    // Formulario de registro
    this.registroForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      usuario: ['', [Validators.required, Validators.minLength(3)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordsMatch });
  }

  ngOnInit(): void {
    this.socialAuthService.authState.subscribe((user: SocialUser) => {
      if (user) {
        console.log('Usuario de Google:', user);
        this.handleGoogleLogin(user);
      }
    });
  }

  // 👇 Cambiar entre tabs
  cambiarModo(modo: 'login' | 'registro' | 'codigo'): void {
    this.modo = modo;
    this.errorMsg = '';
    this.successMsg = '';
    this.loginForm.reset();
    this.registroForm.reset();
    this.codigoForm.reset();
  }

  // Validador: las contraseñas coinciden
  passwordsMatch(group: AbstractControl): ValidationErrors | null {
    const pass = group.get('password')?.value;
    const confirm = group.get('confirmPassword')?.value;
    return pass === confirm ? null : { notMatch: true };
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  togglePasswordRegistro(): void {
    this.showPasswordRegistro = !this.showPasswordRegistro;
  }

  // ================================
  // LOGIN TRADICIONAL
  // ================================
  login(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMsg = '';

    const { usuario, password } = this.loginForm.value;
    // Si parece email, lo mandamos como email; si no, como usuario
    const payload = usuario.includes('@')
      ? { email: usuario, password }
      : { usuario, password };

    this.authService.login(payload as any).subscribe({
      next: (resp: any) => this.guardarSesion(resp),
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.msg || 'Credenciales incorrectas';
      }
    });
  }

  // ================================
  // REGISTRO PÚBLICO (dueño de torneo)
  // ================================
  registrar(): void {
    if (this.registroForm.invalid) {
      this.registroForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMsg = '';
    this.successMsg = '';

    const { nombre, email, usuario, password } = this.registroForm.value;

    this.authService.registroPublico({ nombre, email, usuario, password }).subscribe({
      next: (resp: any) => {
        this.loading = false;

        if (resp.requiereAprobacion) {
          this.successMsg = resp.msg || 'Cuenta creada. Espera aprobación del administrador.';
          this.registroForm.reset();
        } else {
          this.guardarSesion(resp);
        }
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.msg || 'Error al crear la cuenta';
      }
    });
  }

    canjearCodigo(): void {
    if (this.codigoForm.invalid) { this.codigoForm.markAllAsTouched(); return; }
    this.loading = true;
    this.errorMsg = '';

    this.authService.canjearCodigo(this.codigoForm.value).subscribe({
      next: (resp) => {
        this.loading = false;
        sessionStorage.setItem('tokenSetPassword', resp.tokenSetPassword);
        this.router.navigate(['/set-password']);
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.msg || 'Código inválido';
      }
    });
  }

  // ================================
  // LOGIN CON GOOGLE
  // ================================
  // login.component.ts

  handleGoogleLogin(user: SocialUser): void {
      this.loading = true;
      this.errorMsg = '';
      this.successMsg = '';

      if (!user.idToken) {
          this.loading = false;
          this.errorMsg = 'No se pudo obtener el token de Google';
          return;
      }

      this.authService.loginWithGoogle(user.idToken).subscribe({
          next: (resp: any) => {
              // Si el backend pide código (usuario pre-creado por admin)
              if (resp.requiereCodigo) {
                  this.router.navigate(['/verificar-codigo'], {
                      state: {
                          idToken: user.idToken,
                          email: resp.email,
                          nombre: resp.nombre
                      }
                  });
                  return;
              }

              // Si requiere aprobación
              if (resp.requiereAprobacion) {
                  this.loading = false;
                  this.successMsg = resp.msg;
                  return;
              }

              // Login normal
              this.guardarSesion(resp);
          },
          error: (err) => {
              this.loading = false;

              // 🎯 MANEJAR EL 403 CORRECTAMENTE
              if (err.status === 403) {
                  // El backend dice que está pendiente
                  this.successMsg = err?.error?.msg ||
                      'Tu cuenta está pendiente de aprobación. Contacta al coordinador.';
                  return;
              }

              this.errorMsg = err?.error?.msg || 'Error al iniciar sesión con Google';
          }
      });
  }

    // ================================
    // GUARDAR SESIÓN
    // ================================
    private guardarSesion(resp: any): void {
        sessionStorage.setItem('token', resp.token);
        sessionStorage.setItem('rol', resp.usuario.rol);
        sessionStorage.setItem('usuario', JSON.stringify(resp.usuario));

        this.loading = false;

        switch (resp.usuario.rol) {
            case 'SUPER_ADMIN':
                this.router.navigate(['/super-admin']);
                break;
            case 'ADMIN':
                this.router.navigate(['/admin']);
                break;
            case 'ARBITRO':
                this.router.navigate(['/arbitro']);
                break;
            default:
                this.router.navigate(['/login']);
        }
    }

  
}