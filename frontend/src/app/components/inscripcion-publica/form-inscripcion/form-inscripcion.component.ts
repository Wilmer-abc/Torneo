// form-inscripcion.component.ts
import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
    FormBuilder,
    FormGroup,
    FormArray,
    ReactiveFormsModule,
    Validators
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { InscripcionesService } from '../../../services/inscripciones.service';

@Component({
    selector: 'app-form-inscripcion',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './form-inscripcion.component.html',
    styleUrl: './form-inscripcion.component.css'
})
export class FormInscripcionComponent implements OnInit {

    codigo = signal('');
    inscripcion = signal<any>(null);
    form: FormGroup;
    loading = signal(false);
    errorMsg = signal('');
    cargando = signal(true);

    posiciones = ['Portero', 'Defensa', 'Mediocampista', 'Delantero'];

    constructor(
        private fb: FormBuilder,
        private route: ActivatedRoute,
        private router: Router,
        private inscripcionesService: InscripcionesService
    ) {
        this.form = this.fb.group({
            nombre: ['', [Validators.required, Validators.minLength(3)]],
            delegado: ['', [Validators.required, Validators.minLength(3)]],
            telefono: ['', [Validators.required, Validators.minLength(7)]],
            email: ['', [Validators.email]],
            capitan: [''],
            color_principal: [''],
            color_secundario: [''],
            jugadores: this.fb.array([])
        });
    }

    ngOnInit(): void {
        const cod = this.route.snapshot.paramMap.get('codigo') || '';
        console.log('Código de inscripción:', cod);
        this.codigo.set(cod);

        if (!cod) {
            this.router.navigate(['/']);
            return;
        }

        this.cargarInscripcion(cod);

        // Empezar con 5 jugadores
        for (let i = 0; i < 5; i++) {
            this.agregarJugador();
        }
    }

    cargarInscripcion(codigo: string): void {
        this.inscripcionesService.obtenerInscripcion(codigo).subscribe({
            next: (data) => {
                this.inscripcion.set(data);
                this.cargando.set(false);
            },
            error: (err) => {
                this.errorMsg.set(err?.error?.msg || 'Código inválido');
                this.cargando.set(false);
            }
        });
    }

    get jugadores(): FormArray {
        return this.form.get('jugadores') as FormArray;
    }

    agregarJugador(): void {
        const jugadorForm = this.fb.group({
            nombre: ['', Validators.required],
            dorsal: [''],
            posicion: [''],
            es_capitan: [false]
        });
        this.jugadores.push(jugadorForm);
    }

    eliminarJugador(index: number): void {
        if (this.jugadores.length > 1) {
            this.jugadores.removeAt(index);
        }
    }

    guardar(): void {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            this.errorMsg.set('Completa los campos obligatorios');
            return;
        }

        // Filtrar jugadores vacíos
        const jugadoresValidos = this.jugadores.value.filter((j: any) => j.nombre?.trim());

        if (jugadoresValidos.length < 5) {
            this.errorMsg.set('Necesitas al menos 5 jugadores');
            return;
        }

        this.loading.set(true);
        this.errorMsg.set('');

        const data = {
            ...this.form.value,
            jugadores: jugadoresValidos
        };

        this.inscripcionesService.registrarEquipo(this.codigo(), data).subscribe({
            next: () => {
                this.router.navigate(['/inscripcion/gracias']);
            },
            error: (err) => {
                this.loading.set(false);
                this.errorMsg.set(err?.error?.msg || 'Error enviando inscripción');
            }
        });
    }

    formatearMoneda(monto: any): string {
        return `Q${(Number(monto) || 0).toFixed(2)}`;
    }
}