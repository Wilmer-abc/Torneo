import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ReservacionesService } from '../../../services/reservaciones.service';

@Component({
    selector: 'app-form-reservacion',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterLink],
    templateUrl: './form-reservacion.component.html',
    styleUrl: './form-reservacion.component.css'
})
export class FormReservacionComponent implements OnInit {

    form: FormGroup;
    loading = signal(false);
    errorMsg = signal('');
    successMsg = signal('');

    // Costo por defecto por hora
    costoPorHora = 200;

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private reservacionesService: ReservacionesService
    ) {
        this.form = this.fb.group({
            nombre: ['', [Validators.required, Validators.minLength(3)]],
            telefono: ['', [Validators.required, Validators.minLength(7)]],
            fecha: [this.getHoy(), [Validators.required]],
            hora_inicio: ['10:00', [Validators.required]],
            hora_fin: ['11:00', [Validators.required]],
            costo: [this.costoPorHora, [Validators.required, Validators.min(0)]]
        });

        // Auto-actualizar costo cuando cambie la hora fin
        this.form.get('hora_inicio')?.valueChanges.subscribe(() => this.recalcularCosto());
        this.form.get('hora_fin')?.valueChanges.subscribe(() => this.recalcularCosto());
    }

    ngOnInit(): void {}

    // Auto-calcular hora fin +1 cuando cambia hora inicio
    onHoraInicioChange(): void {
        const inicio = this.form.get('hora_inicio')?.value;
        if (inicio) {
            const [h, m] = inicio.split(':').map(Number);
            const fin = `${String(h + 1).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
            this.form.patchValue({ hora_fin: fin }, { emitEvent: false });
            this.recalcularCosto();
        }
    }

    recalcularCosto(): void {
        const inicio = this.form.get('hora_inicio')?.value;
        const fin = this.form.get('hora_fin')?.value;

        if (inicio && fin) {
            const [hi, mi] = inicio.split(':').map(Number);
            const [hf, mf] = fin.split(':').map(Number);
            const horas = (hf * 60 + mf - (hi * 60 + mi)) / 60;

            if (horas > 0) {
                this.form.patchValue({ costo: horas * this.costoPorHora }, { emitEvent: false });
            }
        }
    }

    guardar(): void {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }

        this.loading.set(true);
        this.errorMsg.set('');
        this.successMsg.set('');

        this.reservacionesService.crear(this.form.value).subscribe({
            next: () => {
                this.loading.set(false);
                this.successMsg.set('✅ Reserva creada exitosamente');

                setTimeout(() => {
                    this.router.navigate(['/admin/reservaciones']);
                }, 1000);
            },
            error: (err) => {
                this.loading.set(false);
                this.errorMsg.set(err?.error?.msg || 'Error creando reserva');
            }
        });
    }

    cancelar(): void {
        this.router.navigate(['/admin/reservaciones']);
    }

    private getHoy(): string {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const dia = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${dia}`;
    }
}