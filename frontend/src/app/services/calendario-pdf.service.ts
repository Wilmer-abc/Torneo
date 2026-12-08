import { Injectable } from '@angular/core';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface CalendarioConfig {
    torneo: {
        nombre: string;
        anio: number;
        cancha?: string;
    };
    logoUrl?: string;         // URL o base64 del logo
    watermarkUrl?: string;    // marca de agua opcional
    tituloExtra?: string;     // Ej: "Partidos Jornada INAUGURAL"
    colorPrimario?: string;   // Ej: '#0d47a1'
    colorSecundario?: string; // Ej: '#f5f5f5'
}

@Injectable({ providedIn: 'root' })
export class CalendarioPdfService {

    // ============================================
    // GENERAR PDF DEL CALENDARIO COMPLETO
    // ============================================
    async generarCalendarioPDF(
        config: CalendarioConfig,
        partidos: any[],
        opciones?: { jornadaEspecifica?: number }
    ): Promise<void> {
        const doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        // Colores
        const colorPrimario = config.colorPrimario || '#0d47a1';
        const colorSecundario = config.colorSecundario || '#f5f5f5';

        // Si es una jornada específica, filtrar
        let partidosFiltrados = partidos;
        if (opciones?.jornadaEspecifica) {
            partidosFiltrados = partidos.filter(p => p.jornada === opciones.jornadaEspecifica);
        }

        // ============================================
        // HEADER (Encabezado)
        // ============================================
        let yPos = 15;

        // Logo (derecha)
        if (config.logoUrl) {
            try {
                doc.addImage(config.logoUrl, 'PNG', pageWidth - 50, 10, 35, 35);
            } catch (e) {
                console.warn('No se pudo cargar el logo');
            }
        }

        // Título principal
        doc.setTextColor(0, 0, 0);
        doc.setFont('times', 'bold');
        doc.setFontSize(16);
        doc.text(this.limpiarTexto(config.torneo.nombre) + ' ' + config.torneo.anio, 15, yPos);

        // Subtítulo: cancha
        yPos += 8;
        doc.setFontSize(13);
        doc.text(`Cancha Sintética "${config.torneo.cancha || 'Principal'}"`, 15, yPos);

        // Subtítulo: jornada
        yPos += 8;
        const tituloJornada = opciones?.jornadaEspecifica
            ? `Partidos Jornada N. ${opciones.jornadaEspecifica}`
            : (config.tituloExtra || 'Partidos del Campeonato');
        doc.text(tituloJornada, 15, yPos);

        yPos += 8;

        // ============================================
        // TABLA DE PARTIDOS
        // ============================================
        // Agrupar por día de la semana
        const partidosPorDia = this.agruparPorDia(partidosFiltrados);

        // Construir filas
        const filas: any[] = [];
        let contador = 1;

        Object.keys(partidosPorDia).forEach(dia => {
            // Fila del día (con colspan)
            filas.push([
                { content: dia.toUpperCase(), colSpan: 4, styles: { halign: 'center', fontStyle: 'bold', fillColor: [245, 245, 245] } }
            ]);

            // Partidos del día
            partidosPorDia[dia].forEach(p => {
                filas.push([
                    contador.toString(),
                    this.formatearFecha(p.fecha),
                    `${p.local?.nombre || 'Local'}   VRS   ${p.visitante?.nombre || 'Visitante'}`,
                    `${this.formatearHora(p.hora)} horas`
                ]);
                contador++;
            });
        });

        // Generar tabla
        autoTable(doc, {
            startY: yPos,
            head: [['No.', 'Fecha', 'Equipos', 'Horarios']],
            body: filas,
            theme: 'grid',
            styles: {
                font: 'times',
                fontSize: 10,
                cellPadding: 2,
                lineColor: [0, 0, 0],
                lineWidth: 0.3,
                textColor: [0, 0, 0]
            },
            headStyles: {
                fillColor: [255, 255, 255],
                textColor: [0, 0, 0],
                fontStyle: 'bold',
                halign: 'center',
                fontSize: 11,
                lineWidth: 0.4
            },
            columnStyles: {
                0: { cellWidth: 15, halign: 'center' },
                1: { cellWidth: 30, halign: 'center' },
                2: { cellWidth: 100, halign: 'center' },
                3: { cellWidth: 30, halign: 'center' }
            },
            margin: { left: 15, right: 15 },
            didDrawPage: (data) => {
                // Footer en cada página
                const pageCount = doc.getNumberOfPages();
                doc.setFontSize(8);
                doc.setFont('times', 'italic');
                doc.setTextColor(150);
                doc.text(
                    `Página ${doc.getCurrentPageInfo().pageNumber} de ${pageCount}`,
                    pageWidth - 20,
                    pageHeight - 8,
                    { align: 'right' }
                );
            }
        });

        // ============================================
        // GUARDAR
        // ============================================
        const nombreArchivo = opciones?.jornadaEspecifica
            ? `calendario_${this.slug(config.torneo.nombre)}_J${opciones.jornadaEspecifica}.pdf`
            : `calendario_${this.slug(config.torneo.nombre)}_completo.pdf`;

        doc.save(nombreArchivo);
    }

    // ============================================
    // GENERAR PDF DE UNA JORNADA ESPECÍFICA
    // ============================================
    async generarJornadaPDF(
        config: CalendarioConfig,
        partidos: any[],
        jornada: number
    ): Promise<void> {
        return this.generarCalendarioPDF(config, partidos, { jornadaEspecifica: jornada });
    }

    // ============================================
    // GENERAR PDF CON TODAS LAS JORNADAS (una por página)
    // ============================================
    async generarTodasJornadasPDF(
        config: CalendarioConfig,
        partidos: any[]
    ): Promise<void> {
        const jornadas = [...new Set(partidos.map(p => p.jornada))].sort((a, b) => (a || 0) - (b || 0));

        const doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        for (let idx = 0; idx < jornadas.length; idx++) {
            const jornada = jornadas[idx];
            const partidosJornada = partidos.filter(p => p.jornada === jornada);

            if (idx > 0) doc.addPage();

            // HEADER
            let yPos = 15;

            if (config.logoUrl) {
                try {
                    doc.addImage(config.logoUrl, 'PNG', pageWidth - 50, 10, 35, 35);
                } catch (e) {}
            }

            doc.setTextColor(0, 0, 0);
            doc.setFont('times', 'bold');
            doc.setFontSize(16);
            doc.text(this.limpiarTexto(config.torneo.nombre) + ' ' + config.torneo.anio, 15, yPos);

            yPos += 8;
            doc.setFontSize(13);
            doc.text(`Cancha Sintética "${config.torneo.cancha || 'Principal'}"`, 15, yPos);

            yPos += 8;
            doc.text(`Partidos Jornada N. ${jornada}`, 15, yPos);

            yPos += 8;

            // TABLA
            const filas = this.construirFilas(partidosJornada);

            autoTable(doc, {
                startY: yPos,
                head: [['No.', 'Fecha', 'Equipos', 'Horarios']],
                body: filas,
                theme: 'grid',
                styles: {
                    font: 'times',
                    fontSize: 10,
                    cellPadding: 2,
                    lineColor: [0, 0, 0],
                    lineWidth: 0.3
                },
                headStyles: {
                    fillColor: [255, 255, 255],
                    textColor: [0, 0, 0],
                    fontStyle: 'bold',
                    halign: 'center',
                    fontSize: 11,
                    lineWidth: 0.4
                },
                columnStyles: {
                    0: { cellWidth: 15, halign: 'center' },
                    1: { cellWidth: 30, halign: 'center' },
                    2: { cellWidth: 100, halign: 'center' },
                    3: { cellWidth: 30, halign: 'center' }
                },
                margin: { left: 15, right: 15 }
            });

            // Footer
            doc.setFontSize(8);
            doc.setFont('times', 'italic');
            doc.setTextColor(150);
            doc.text(
                `Página ${idx + 1} de ${jornadas.length}`,
                pageWidth - 20,
                pageHeight - 8,
                { align: 'right' }
            );
        }

        doc.save(`calendario_${this.slug(config.torneo.nombre)}_jornadas.pdf`);
    }

    // ============================================
    // HELPERS
    // ============================================
    private agruparPorDia(partidos: any[]): { [key: string]: any[] } {
        const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
        const orden = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

        const grupos: { [key: string]: any[] } = {};

        // Ordenar por fecha y hora
        const ordenados = [...partidos].sort((a, b) => {
            if (a.fecha !== b.fecha) return (a.fecha || '').localeCompare(b.fecha || '');
            return (a.hora || '').localeCompare(b.hora || '');
        });

        ordenados.forEach(p => {
            if (!p.fecha) return;
            const dia = DIAS[new Date(p.fecha + 'T12:00:00').getDay()];
            if (!grupos[dia]) grupos[dia] = [];
            grupos[dia].push(p);
        });

        // Reordenar según el orden de la semana
        const gruposOrdenados: { [key: string]: any[] } = {};
        orden.forEach(d => {
            if (grupos[d]) gruposOrdenados[d] = grupos[d];
        });

        return gruposOrdenados;
    }

    private construirFilas(partidos: any[]): any[] {
        const partidosPorDia = this.agruparPorDia(partidos);
        const filas: any[] = [];
        let contador = 1;

        Object.keys(partidosPorDia).forEach(dia => {
            filas.push([
                { content: dia.toUpperCase(), colSpan: 4, styles: { halign: 'center', fontStyle: 'bold', fillColor: [245, 245, 245] } }
            ]);

            partidosPorDia[dia].forEach(p => {
                filas.push([
                    contador.toString(),
                    this.formatearFecha(p.fecha),
                    `${p.local?.nombre || 'Local'}   VRS   ${p.visitante?.nombre || 'Visitante'}`,
                    `${this.formatearHora(p.hora)} horas`
                ]);
                contador++;
            });
        });

        return filas;
    }

    private formatearFecha(fecha?: string): string {
        if (!fecha) return '-';
        const [y, m, d] = fecha.split('-');
        return `${d}/${m}/${y}`;
    }

    private formatearHora(hora?: string): string {
        if (!hora) return '-';
        return hora.substring(0, 5);
    }

    private limpiarTexto(texto: string): string {
        return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    private slug(texto: string): string {
        return texto
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, '_')
            .replace(/[^a-z0-9_]/g, '');
    }
}