import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ReservacionesService, Reservacion } from '../../../services/reservaciones.service';

@Component({
    selector: 'app-detalle-dia',
    standalone: true,
    imports: [CommonModule, RouterLink],
    templateUrl: './detalle-dia.component.html',
    styleUrl: './detalle-dia.component.css'
})
export class DetalleDiaComponent implements OnInit {

    fecha = signal('');
    diaSemana = signal('');
    reservas = signal<Reservacion[]>([]);
    totales = signal({ reservas: 0, horas: 0, ingresos: 0 });
    cargando = signal(true);
    errorMsg = signal('');
    mensaje = signal('');

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private reservacionesService: ReservacionesService
    ) {}

    ngOnInit(): void {
        this.route.params.subscribe(params => {
            this.fecha.set(params['fecha']);
            this.cargar();
        });
    }

    cargar(): void {
        this.cargando.set(true);
        this.reservacionesService.listarPorDia(this.fecha()).subscribe({
            next: (data) => {
                const reservasArray = data.reservas || [];

                this.reservas.set(reservasArray);
                this.diaSemana.set(data.dia_semana);

                // ✅ Contar reservas (no usar el array completo)
                this.totales.set({
                    reservas: reservasArray.length,                    // 👈 length, no data.reservas
                    horas: Number(data.horas) || 0,                    // 👈 forzar número
                    ingresos: Number(data.ingresos) || 0               // 👈 forzar número
                });

                this.cargando.set(false);
            },
            error: (err) => {
                this.errorMsg.set(err?.error?.msg || 'Error cargando reservas');
                this.cargando.set(false);
            }
        });
    }

    cancelar(reserva: Reservacion): void {
        if (!confirm(`¿Cancelar la reserva de ${reserva.nombre}?`)) return;

        this.reservacionesService.cancelar(reserva.id).subscribe({
            next: () => {
                this.mostrarMensaje('Reserva cancelada');
                this.cargar();
            },
            error: (err) => this.errorMsg.set(err?.error?.msg || 'Error cancelando')
        });
    }

    reactivar(reserva: Reservacion): void {
        if (!confirm(`¿Reactivar la reserva de ${reserva.nombre}?`)) return;

        this.reservacionesService.reactivar(reserva.id).subscribe({
            next: () => {
                this.mostrarMensaje('Reserva reactivada');
                this.cargar();
            },
            error: (err) => this.errorMsg.set(err?.error?.msg || 'Error reactivando')
        });
    }

    eliminar(reserva: Reservacion): void {
        if (!confirm(`⚠️ ¿Eliminar definitivamente la reserva de ${reserva.nombre}?`)) return;

        this.reservacionesService.eliminar(reserva.id).subscribe({
            next: () => {
                this.mostrarMensaje('Reserva eliminada');
                this.cargar();
            },
            error: (err) => this.errorMsg.set(err?.error?.msg || 'Error eliminando')
        });
    }

    volver(): void {
        this.router.navigate(['/admin/reservaciones']);
    }

    formatearHora(hora: string): string {
        return hora.substring(0, 5);   // "10:00:00" → "10:00"
    }

    formatearMoneda(monto: any): string {
        const num = Number(monto) || 0;   // 👈 convierte a número, 0 si falla
        return `$${num.toFixed(2)}`;
    }

    private mostrarMensaje(msg: string): void {
        this.mensaje.set(msg);
        setTimeout(() => this.mensaje.set(''), 3000);
    }
}