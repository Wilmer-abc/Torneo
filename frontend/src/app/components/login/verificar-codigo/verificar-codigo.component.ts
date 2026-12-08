// verificar-codigo.component.ts
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';

@Component({
    selector: 'app-verificar-codigo',
    standalone: true,
    imports: [ReactiveFormsModule, CommonModule],
    templateUrl: './verificar-codigo.component.html'
})
export class VerificarCodigoComponent implements OnInit {
    codigoForm: FormGroup;
    idToken = '';
    email = '';
    nombre = '';
    loading = false;
    errorMsg = '';

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private http: HttpClient
    ) {
        this.codigoForm = this.fb.group({
            codigo: ['', [Validators.required]]
        });
    }

    ngOnInit(): void {
        const state = history.state;
        this.idToken = state?.idToken || '';
        this.email = state?.email || '';
        this.nombre = state?.nombre || '';

        if (!this.idToken) {
            this.router.navigate(['/login']);
        }
    }

    onSubmit(): void {
        if (this.codigoForm.invalid) return;

        this.loading = true;
        this.errorMsg = '';

        this.http.post('http://localhost:3000/api/auth/verificar-codigo', {
            idToken: this.idToken,
            codigo: this.codigoForm.value.codigo.trim().toUpperCase()
        }).subscribe({
            next: (resp: any) => {
                sessionStorage.setItem('token', resp.token);
                sessionStorage.setItem('rol', resp.usuario.rol);
                sessionStorage.setItem('usuario', JSON.stringify(resp.usuario));

                alert(resp.mensaje);   // "¡Bienvenido Pedro!"

                this.router.navigate([
                    resp.usuario.rol === 'ADMIN' ? '/dashboard' : '/arbitro'
                ]);
            },
            error: (err) => {
                this.loading = false;
                this.errorMsg = err?.error?.msg || 'Código incorrecto';
            }
        });
    }
}