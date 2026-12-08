import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
    ReservacionesService,
    Reportes,
    Reservacion
} from '../../../services/reservaciones.service';
import { PdfService } from '../../../services/pdf.service';

@Component({
    selector: 'app-reportes',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './reportes.component.html',
    styleUrl: './reportes.component.css'
})
export class ReportesComponent implements OnInit {

    desde = signal('');
    hasta = signal('');
    reportes = signal<Reportes | null>(null);
    reservas = signal<Reservacion[]>([]);       // 👈 guardamos las reservas
    cargando = signal(false);
    descargando = signal(false);
    errorMsg = signal('');

    constructor(
        private reservacionesService: ReservacionesService,
        private pdfService: PdfService
    ) {}

    ngOnInit(): void {
        const hoy = new Date();
        const primerDia = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        const ultimoDia = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);

        this.desde.set(this.formatFecha(primerDia));
        this.hasta.set(this.formatFecha(ultimoDia));
        this.cargar();
    }

    cargar(): void {
        if (!this.desde() || !this.hasta()) return;

        this.cargando.set(true);
        this.errorMsg.set('');

        // Cargar resumen
        this.reservacionesService.reportes(this.desde(), this.hasta()).subscribe({
            next: (data) => {
                this.reportes.set(data);
                this.cargando.set(false);
            },
            error: (err) => {
                this.errorMsg.set(err?.error?.msg || 'Error cargando reportes');
                this.cargando.set(false);
            }
        });

        // Cargar reservas detalladas (para el PDF)
        this.reservacionesService.listar(this.desde(), this.hasta(), 'confirmada').subscribe({
            next: (data) => {
                this.reservas.set(data);
            }
        });
    }

    // ============================================
    // DESCARGAS PDF
    // ============================================

    // Descargar el reporte del período actual (el que está en pantalla)
    descargarActual(): void {
        const rep = this.reportes();
        if (!rep) return;

        this.descargando.set(true);

        try {
            this.pdfService.generarReporteGeneral(rep, this.reservas());
        } catch (err) {
            console.error('Error generando PDF:', err);
            this.errorMsg.set('Error generando el PDF');
        } finally {
            this.descargando.set(false);
        }
    }

    // Descargar solo el mes actual
    descargarMesActual(): void {
        const hoy = new Date();
        const primerDia = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        const ultimoDia = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);

        this.descargarPorRango(
            this.formatFecha(primerDia),
            this.formatFecha(ultimoDia),
            `mes_${hoy.getFullYear()}_${hoy.getMonth() + 1}`
        );
    }

    // Descargar solo la semana actual
    descargarSemanaActual(): void {
        const hoy = new Date();
        const dia = hoy.getDay();
        const diff = dia === 0 ? -6 : 1 - dia;
        const inicio = new Date(hoy);
        inicio.setDate(hoy.getDate() + diff);
        const fin = new Date(inicio);
        fin.setDate(inicio.getDate() + 6);

        this.descargarPorRango(
            this.formatFecha(inicio),
            this.formatFecha(fin),
            `semana_${this.formatFecha(inicio)}`
        );
    }

    // Descargar el mes anterior completo
    descargarMesPasado(): void {
        const hoy = new Date();
        const primerDia = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
        const ultimoDia = new Date(hoy.getFullYear(), hoy.getMonth(), 0);

        this.descargarPorRango(
            this.formatFecha(primerDia),
            this.formatFecha(ultimoDia),
            `mes_${primerDia.getFullYear()}_${primerDia.getMonth() + 1}`
        );
    }

    // Descargar un rango personalizado
    private descargarPorRango(desde: string, hasta: string, nombre: string): void {
        this.descargando.set(true);
        this.errorMsg.set('');

        // Cargar datos frescos para ese rango
        this.reservacionesService.reportes(desde, hasta).subscribe({
            next: (rep) => {
                this.reservacionesService.listar(desde, hasta, 'confirmada').subscribe({
                    next: (reservas) => {
                        try {
                            this.pdfService.generarReporteGeneral(rep, reservas);
                        } catch (err) {
                            console.error('Error generando PDF:', err);
                            this.errorMsg.set('Error generando el PDF');
                        } finally {
                            this.descargando.set(false);
                        }
                    },
                    error: () => {
                        this.errorMsg.set('Error cargando reservas');
                        this.descargando.set(false);
                    }
                });
            },
            error: (err) => {
                this.errorMsg.set(err?.error?.msg || 'Error cargando reportes');
                this.descargando.set(false);
            }
        });
    }

    // ============================================
    // PRESETS
    // ============================================
    esteMes(): void {
        const hoy = new Date();
        this.desde.set(this.formatFecha(new Date(hoy.getFullYear(), hoy.getMonth(), 1)));
        this.hasta.set(this.formatFecha(new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0)));
        this.cargar();
    }

    mesPasado(): void {
        const hoy = new Date();
        this.desde.set(this.formatFecha(new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1)));
        this.hasta.set(this.formatFecha(new Date(hoy.getFullYear(), hoy.getMonth(), 0)));
        this.cargar();
    }

    ultimos30(): void {
        const hoy = new Date();
        const hace30 = new Date();
        hace30.setDate(hoy.getDate() - 30);
        this.desde.set(this.formatFecha(hace30));
        this.hasta.set(this.formatFecha(hoy));
        this.cargar();
    }

    // ============================================
    // HELPERS
    // ============================================
    getMaxReservas(): number {
        const dias = this.reportes()?.por_dia_semana || [];
        return Math.max(...dias.map(d => Number(d.reservas)), 1);
    }

    getAnchoBarra(reservas: number): string {
        return `${(Number(reservas) / this.getMaxReservas()) * 100}%`;
    }

    formatearMoneda(monto: any): string {
        return `Q${(Number(monto) || 0).toFixed(2)}`;
    }

    private formatFecha(fecha: Date): string {
        const y = fecha.getFullYear();
        const m = String(fecha.getMonth() + 1).padStart(2, '0');
        const d = String(fecha.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
}