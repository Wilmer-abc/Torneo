// pdf.service.ts
import { Injectable } from '@angular/core';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface ReporteData {
    periodo: { desde: string; hasta: string };
    totales: {
        reservas: number;
        horas: number;
        ingresos: number;
        promedio_por_reserva: number;
    };
    por_dia_semana: any[];
    por_hora: any[];
    dia_mas_ocupado: any;
    hora_mas_popular: any;
}

export interface ReservaDetalle {
    id: number;
    nombre: string;
    telefono: string;
    fecha: string;
    hora_inicio: string;
    hora_fin: string;
    costo: number;
    estado: string;
    dia_semana?: string;
}

@Injectable({ providedIn: 'root' })
export class PdfService {

    private readonly COLOR_PRIMARIO = '#0d47a1';
    private readonly COLOR_ACENTO = '#1976d2';
    private readonly COLOR_EXITO = '#2e7d32';

    // ============================================
    // REPORTE GENERAL (resumen ejecutivo)
    // ============================================
    generarReporteGeneral(reporte: ReporteData, reservas: ReservaDetalle[]): void {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();

        // ---------- HEADER ----------
        doc.setFillColor(this.COLOR_PRIMARIO);
        doc.rect(0, 0, pageWidth, 35, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        doc.text(' FutControl', 14, 15);

        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        doc.text('Reporte de Reservaciones', 14, 25);

        doc.setTextColor(0, 0, 0);

        // ---------- INFO DEL PERIODO ----------
        let yPos = 50;
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text('Período:', 14, yPos);
        doc.setFont('helvetica', 'normal');
        doc.text(`${this.formatearFecha(reporte.periodo.desde)} al ${this.formatearFecha(reporte.periodo.hasta)}`, 40, yPos);

        yPos += 8;
        doc.setFont('helvetica', 'bold');
        doc.text('Generado:', 14, yPos);
        doc.setFont('helvetica', 'normal');
        doc.text(new Date().toLocaleString('es-GT'), 40, yPos);

        // ---------- TARJETAS DE TOTALES ----------
        yPos += 15;
        const cardWidth = (pageWidth - 28 - 12) / 4;
        const cardHeight = 25;

        const totales = [
            { label: 'Reservas', valor: reporte.totales.reservas.toString(), icon: '' },
            { label: 'Horas', valor: `${reporte.totales.horas}h`, icon: '' },
            { label: 'Ingresos', valor: this.formatearMoneda(reporte.totales.ingresos), icon: '' },
            { label: 'Promedio', valor: this.formatearMoneda(reporte.totales.promedio_por_reserva), icon: '' }
        ];

        totales.forEach((t, i) => {
            const x = 14 + i * (cardWidth + 4);
            doc.setFillColor(i === 2 ? '#ffd54f' : '#f0f4f8');
            doc.roundedRect(x, yPos, cardWidth, cardHeight, 3, 3, 'F');

            doc.setTextColor(i === 2 ? '#0d47a1' : '#333');
            doc.setFontSize(8);
            doc.setFont('helvetica', 'normal');
            doc.text(t.label.toUpperCase(), x + 4, yPos + 8);

            doc.setFontSize(13);
            doc.setFont('helvetica', 'bold');
            doc.text(t.valor, x + 4, yPos + 19);
        });

        doc.setTextColor(0, 0, 0);

        // ---------- INSIGHTS ----------
        yPos += cardHeight + 12;
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(this.COLOR_PRIMARIO);
        doc.text('Insights', 14, yPos);

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(10);
        yPos += 7;

        if (reporte.dia_mas_ocupado) {
            doc.setFont('helvetica', 'bold');
            doc.text('Día más ocupado:', 14, yPos);
            doc.setFont('helvetica', 'normal');
            doc.text(`${reporte.dia_mas_ocupado.dia} (${reporte.dia_mas_ocupado.reservas} reservas)`, 55, yPos);
            yPos += 6;
        }

        if (reporte.hora_mas_popular) {
            doc.setFont('helvetica', 'bold');
            doc.text('Hora más popular:', 14, yPos);
            doc.setFont('helvetica', 'normal');
            doc.text(`${reporte.hora_mas_popular.hora} (${reporte.hora_mas_popular.reservas} reservas)`, 55, yPos);
            yPos += 6;
        }

        // ---------- TABLA POR DÍA DE LA SEMANA ----------
        yPos += 8;
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(this.COLOR_PRIMARIO);
        doc.text('Reservas por día de la semana', 14, yPos);
        doc.setTextColor(0, 0, 0);

        autoTable(doc, {
            startY: yPos + 3,
            head: [['Día', 'Reservas', 'Horas', 'Ingresos']],
            body: reporte.por_dia_semana.map(d => [
                d.dia,
                d.reservas.toString(),
                `${d.horas}h`,
                this.formatearMoneda(d.ingresos)
            ]),
            theme: 'striped',
            headStyles: { fillColor: this.COLOR_PRIMARIO, textColor: 255, fontStyle: 'bold' },
            styles: { fontSize: 10 },
            margin: { left: 14, right: 14 }
        });

        // ---------- TABLA DE TODAS LAS RESERVAS ----------
        if (reservas.length > 0) {
            const finalY = (doc as any).lastAutoTable.finalY + 12;

            doc.setFontSize(12);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(this.COLOR_PRIMARIO);
            doc.text('Detalle de todas las reservas', 14, finalY);
            doc.setTextColor(0, 0, 0);

            autoTable(doc, {
                startY: finalY + 3,
                head: [['Fecha', 'Día', 'Hora', 'Cliente', 'Teléfono', 'Costo']],
                body: reservas.map(r => [
                    this.formatearFechaCorta(r.fecha),
                    r.dia_semana || this.getDiaSemana(r.fecha),
                    `${this.formatearHora(r.hora_inicio)} - ${this.formatearHora(r.hora_fin)}`,
                    r.nombre,
                    r.telefono,
                    this.formatearMoneda(r.costo)
                ]),
                theme: 'grid',
                headStyles: { fillColor: this.COLOR_ACENTO, textColor: 255, fontStyle: 'bold' },
                styles: { fontSize: 9 },
                columnStyles: {
                    5: { halign: 'right', fontStyle: 'bold' }
                },
                margin: { left: 14, right: 14 },
                didDrawPage: (data) => {
                    // Footer en cada página
                    const pageCount = doc.getNumberOfPages();
                    const pageCurrent = doc.getCurrentPageInfo().pageNumber;
                    doc.setFontSize(8);
                    doc.setTextColor(150);
                    doc.text(
                        `Página ${pageCurrent} de ${pageCount}`,
                        pageWidth - 30,
                        doc.internal.pageSize.getHeight() - 10
                    );
                }
            });
        }

        // ---------- PIE CON TOTAL ----------
        const finalY = (doc as any).lastAutoTable?.finalY || yPos;

        if (finalY > doc.internal.pageSize.getHeight() - 40) {
            doc.addPage();
        }

        const totalY = Math.min(finalY + 15, doc.internal.pageSize.getHeight() - 20);
        doc.setFillColor(this.COLOR_EXITO);
        doc.roundedRect(14, totalY, pageWidth - 28, 18, 3, 3, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(13);
        doc.setFont('helvetica', 'bold');
        doc.text('TOTAL DE INGRESOS:', 20, totalY + 12);
        doc.text(
            this.formatearMoneda(reporte.totales.ingresos),
            pageWidth - 20,
            totalY + 12,
            { align: 'right' }
        );

        // ---------- GUARDAR ----------
        const nombre = `reporte_reservaciones_${reporte.periodo.desde}_al_${reporte.periodo.hasta}.pdf`;
        doc.save(nombre);
    }

    // ============================================
    // REPORTE DE UN MES ESPECÍFICO
    // ============================================
    generarReporteMensual(
        reporte: ReporteData,
        reservas: ReservaDetalle[],
        mes: string,
        anio: number
    ): void {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();

        // Header
        doc.setFillColor(this.COLOR_PRIMARIO);
        doc.rect(0, 0, pageWidth, 35, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        doc.text('⚽ FutControl', 14, 15);

        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        doc.text(`Reporte Mensual - ${mes} ${anio}`, 14, 25);

        doc.setTextColor(0, 0, 0);

        // ... aquí puedes reusar la lógica del reporte general
        // o hacer una versión más compacta

        this.generarReporteGeneral(reporte, reservas);
    }

    // ============================================
    // REPORTE DE UNA SEMANA ESPECÍFICA
    // ============================================
    generarReporteSemanal(
        reporte: ReporteData,
        reservas: ReservaDetalle[],
        fechaInicio: string,
        fechaFin: string
    ): void {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();

        doc.setFillColor(this.COLOR_PRIMARIO);
        doc.rect(0, 0, pageWidth, 35, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        doc.text('⚽ FutControl', 14, 15);

        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        doc.text(`Reporte Semanal`, 14, 22);
        doc.text(`${this.formatearFecha(fechaInicio)} - ${this.formatearFecha(fechaFin)}`, 14, 29);

        doc.setTextColor(0, 0, 0);

        this.generarReporteGeneral(reporte, reservas);
    }

    // ============================================
    // HELPERS
    // ============================================
    private formatearMoneda(monto: any): string {
        const num = Number(monto) || 0;
        return `Q${num.toFixed(2)}`;   // 👈 cambia Q por $ si prefieres
    }

    private formatearFecha(fecha: string): string {
        if (!fecha) return '';
        const [y, m, d] = fecha.split('-');
        const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
        return `${parseInt(d)} ${meses[parseInt(m) - 1]} ${y}`;
    }

    private formatearFechaCorta(fecha: string): string {
        if (!fecha) return '';
        const [y, m, d] = fecha.split('-');
        return `${d}/${m}/${y}`;
    }

    private formatearHora(hora: string): string {
        if (!hora) return '';
        return hora.substring(0, 5);
    }

    private getDiaSemana(fecha: string): string {
        const d = new Date(fecha + 'T12:00:00');
        const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
        return dias[d.getDay()];
    }
}