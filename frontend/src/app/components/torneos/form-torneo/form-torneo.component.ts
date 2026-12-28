import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TorneosService } from '../../../services/torneos.service';

@Component({
    selector: 'app-form-torneo',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterLink],
    templateUrl: './form-torneo.component.html',
    styleUrl: './form-torneo.component.css'
})
export class FormTorneoComponent implements OnInit {

    form: FormGroup;
    modoEdicion = signal(false);
    torneoId = signal<number | null>(null);
    loading = signal(false);
    errorMsg = signal('');
    successMsg = signal('');

    estados = [
        { valor: 'inscripcion', label: '📝 Inscripción' },
        { valor: 'en_curso', label: '🟢 En curso' },
        { valor: 'finalizado', label: '🏁 Finalizado' },
        { valor: 'cancelado', label: '❌ Cancelado' }
    ];

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private route: ActivatedRoute,
        private torneosService: TorneosService
    ) {
        this.form = this.fb.group({
            nombre: ['', [Validators.required, Validators.minLength(3)]],
            anio: [new Date().getFullYear(), [Validators.required, Validators.min(2020), Validators.max(2100)]],
            fecha_inicio: [''],
            fecha_fin: [''],
            logo_url: [''],
            color_primario: ['#0d47a1'],
            color_secundario: ['#1976d2'],
            watermark_url: [''],
            titulo_reporte: [''],
            subtitulo_reporte: [''],
            costo_inscripcion: [0, [Validators.min(0)]],
            multa_amarilla: [0, [Validators.min(0)]],
            multa_roja: [0, [Validators.min(0)]],
            estado: ['inscripcion']
        });
    }

    ngOnInit(): void {
        const id = this.route.snapshot.paramMap.get('id');
        if (id) {
            this.modoEdicion.set(true);
            this.torneoId.set(+id);
            this.cargarTorneo(+id);
        }
    }

    cargarTorneo(id: number): void {
        this.loading.set(true);
        this.torneosService.obtener(id).subscribe({
            next: (t) => {
                this.form.patchValue({
                    nombre: t.nombre,
                    anio: t.anio,
                    fecha_inicio: t.fecha_inicio || '',
                    fecha_fin: t.fecha_fin || '',
                    costo_inscripcion: Number(t.costo_inscripcion) || 0,
                    multa_amarilla: Number(t.multa_amarilla) || 0,
                    multa_roja: Number(t.multa_roja) || 0,
                    estado: t.estado || 'inscripcion'
                });
                this.loading.set(false);
            },
            error: () => {
                this.errorMsg.set('Error cargando torneo');
                this.loading.set(false);
            }
        });
    }

    guardar(): void {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }

        // Validación: fecha inicio < fecha fin
        const inicio = this.form.get('fecha_inicio')?.value;
        const fin = this.form.get('fecha_fin')?.value;

        if (inicio && fin && inicio > fin) {
            this.errorMsg.set('La fecha de inicio debe ser anterior a la fecha fin');
            return;
        }

        this.loading.set(true);
        this.errorMsg.set('');
        this.successMsg.set('');

        if (this.modoEdicion()) {
            this.torneosService.actualizar(this.torneoId()!, this.form.value).subscribe({
                next: () => {
                    this.successMsg.set('✅ Torneo actualizado');
                    setTimeout(() => this.router.navigate(['/admin/torneos']), 1000);
                },
                error: (err) => {
                    this.loading.set(false);
                    this.errorMsg.set(err?.error?.msg || 'Error actualizando');
                }
            });
        } else {
            this.torneosService.crear(this.form.value).subscribe({
                next: () => {
                    this.successMsg.set('✅ Torneo creado exitosamente');
                    setTimeout(() => this.router.navigate(['/admin/torneos']), 1000);
                },
                error: (err) => {
                    this.loading.set(false);
                    this.errorMsg.set(err?.error?.msg || 'Error creando torneo');
                }
            });
        }
    }

    cancelar(): void {
        this.router.navigate(['/admin/torneos']);
    }
}