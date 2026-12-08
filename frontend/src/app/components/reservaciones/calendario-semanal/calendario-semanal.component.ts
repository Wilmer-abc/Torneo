import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
    ReservacionesService,
    ResumenSemana,
    ResumenDia
} from '../../../services/reservaciones.service';

@Component({
    selector: 'app-calendario-semanal',
    standalone: true,
    imports: [CommonModule, RouterLink],
    templateUrl: './calendario-semanal.component.html',
    styleUrl: './calendario-semanal.component.css'
})
export class CalendarioSemanalComponent implements OnInit {

    semanaActual = signal<Date>(this.getInicioSemana(new Date()));
    resumen = signal<ResumenSemana | null>(null);
    cargando = signal(true);
    errorMsg = signal('');

    // Días de la semana actual
    diasSemana = computed<ResumenDia[]>(() => {
        const inicio = this.semanaActual();
        const resumenData = this.resumen();
        const dias: ResumenDia[] = [];

        for (let i = 0; i < 7; i++) {
            const fecha = new Date(inicio);
            fecha.setDate(fecha.getDate() + i);
            const fechaStr = this.formatFecha(fecha);
            const diaData = resumenData?.por_dia.find(d => d.fecha === fechaStr);
            const nombresDias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

            dias.push({
                fecha: fechaStr,
                dia: nombresDias[fecha.getDay()],
                reservas: diaData?.reservas || 0,
                horas: diaData?.horas || 0,
                ingresos: diaData?.ingresos || 0
            });
        }

        return dias;
    });

    // Rango de la semana (para mostrar en el header)
    rangoSemana = computed(() => {
        const inicio = this.semanaActual();
        const fin = new Date(inicio);
        fin.setDate(fin.getDate() + 6);
        return `${this.formatFechaBonita(inicio)} - ${this.formatFechaBonita(fin)}`;
    });

    constructor(private reservacionesService: ReservacionesService) {}

    ngOnInit(): void {
        this.cargarResumen();
    }

    cargarResumen(): void {
        this.cargando.set(true);
        this.errorMsg.set('');

        const inicio = this.semanaActual();
        const fin = new Date(inicio);
        fin.setDate(fin.getDate() + 6);

        const desde = this.formatFecha(inicio);
        const hasta = this.formatFecha(fin);

        this.reservacionesService.resumenSemana(desde, hasta).subscribe({
            next: (data) => {
                this.resumen.set(data);
                this.cargando.set(false);
            },
            error: (err) => {
                this.errorMsg.set(err?.error?.msg || 'Error cargando reservas');
                this.cargando.set(false);
            }
        });
    }

    // Navegación de semanas
    semanaAnterior(): void {
        const nueva = new Date(this.semanaActual());
        nueva.setDate(nueva.getDate() - 7);
        this.semanaActual.set(nueva);
        this.cargarResumen();
    }

    semanaSiguiente(): void {
        const nueva = new Date(this.semanaActual());
        nueva.setDate(nueva.getDate() + 7);
        this.semanaActual.set(nueva);
        this.cargarResumen();
    }

    irHoy(): void {
        this.semanaActual.set(this.getInicioSemana(new Date()));
        this.cargarResumen();
    }

    // Helpers
    private getInicioSemana(fecha: Date): Date {
        const d = new Date(fecha);
        const dia = d.getDay();
        const diff = dia === 0 ? -6 : 1 - dia;   // Lunes como inicio
        d.setDate(d.getDate() + diff);
        d.setHours(0, 0, 0, 0);
        return d;
    }

    private formatFecha(fecha: Date): string {
        const y = fecha.getFullYear();
        const m = String(fecha.getMonth() + 1).padStart(2, '0');
        const d = String(fecha.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    private formatFechaBonita(fecha: Date): string {
        const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
        return `${fecha.getDate()} ${meses[fecha.getMonth()]}`;
    }

    esHoy(fechaStr: string): boolean {
        return fechaStr === this.formatFecha(new Date());
    }

    formatearMoneda(monto: number): string {
        return `$${monto.toFixed(2)}`;
    }
}