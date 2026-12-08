// tab-partidos.component.ts
import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PartidosService, Partido } from '../../../../services/partidos.service';
import { EquiposService, Equipo } from '../../../../services/equipos.service';
import { TorneosService, Torneo } from '../../../../services/torneos.service';
import { CalendarioPdfService, CalendarioConfig } from '../../../../services/calendario-pdf.service';

@Component({
    selector: 'app-tab-partidos',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './tab-partidos.component.html',
    styleUrl: './tab-partidos.component.css'
})
export class TabPartidosComponent implements OnInit {

    @Input() torneoId!: number;   // 👈 No se llama con (), es propiedad

    partidos = signal<Partido[]>([]);
    equipos = signal<Equipo[]>([]);
    arbitros = signal<any[]>([]);
    torneo = signal<Torneo | null>(null);   // 👈 NUEVO: guardamos el torneo
    cargando = signal(true);
    mensaje = signal('');
    errorMsg = signal('');

    // Generador
    mostrarGenerador = signal(false);
    fechaInicio = signal('');
    incluirVuelta = signal(false);

    // Filtros
    filtroJornada = signal<number | null>(null);

    // Exportación
    mostrarExportar = signal(false);
    logoUrl = signal<string>('/assets/FutControl.png');

    constructor(
        private partidosService: PartidosService,
        private equiposService: EquiposService,
        private torneosService: TorneosService,
        private calendarioPdfService: CalendarioPdfService
    ) {}

    ngOnInit(): void {
        if (this.torneoId) {
            this.cargarTorneo();      // 👈 Cargar el torneo primero
            this.cargar();
            this.cargarEquipos();
            this.cargarArbitros();
        }
    }

    // ============================================
    // CARGAR TORNEO
    // ============================================
    cargarTorneo(): void {
        this.torneosService.obtener(this.torneoId).subscribe({
            next: (t) => this.torneo.set(t),   // 👈 Guardamos en signal
            error: (err) => console.error('Error cargando torneo:', err)
        });
    }

    // ============================================
    // CARGAR PARTIDOS
    // ============================================
    cargar(): void {
        this.cargando.set(true);
        this.partidosService.listarPorTorneo(this.torneoId).subscribe({
            next: (data) => {
                this.partidos.set(data);
                this.cargando.set(false);
            },
            error: () => this.cargando.set(false)
        });
    }

    // ============================================
    // CARGAR EQUIPOS
    // ============================================
    cargarEquipos(): void {
        this.equiposService.listarPorTorneo(this.torneoId).subscribe({
            next: (data) => this.equipos.set(data.filter(e => e.estado_inscripcion === 'aprobado'))
        });
    }

    // ============================================
    // CARGAR ÁRBITROS (pendiente)
    // ============================================
    cargarArbitros(): void {
        // TODO: Endpoint para listar árbitros
    }

    // ============================================
    // GENERAR PARTIDOS
    // ============================================
    generarPartidos(): void {
        if (!this.fechaInicio()) {
            this.errorMsg.set('Selecciona una fecha de inicio');
            return;
        }

        if (this.equipos().length < 2) {
            this.errorMsg.set('Necesitas al menos 2 equipos aprobados');
            return;
        }

        if (!confirm(`¿Generar partidos para ${this.equipos().length} equipos?`)) return;

        this.cargando.set(true);
        this.partidosService.generarPartidos(this.torneoId, {
            fechaInicio: this.fechaInicio(),
            incluirVuelta: this.incluirVuelta()
        }).subscribe({
            next: (resp) => {
                this.mensaje.set(`✅ ${resp.total} partidos generados en ${resp.jornadas} jornadas`);
                this.mostrarGenerador.set(false);
                setTimeout(() => this.mensaje.set(''), 4000);
                this.cargar();
            },
            error: (err) => {
                this.cargando.set(false);
                this.errorMsg.set(err?.error?.msg || 'Error generando partidos');
            }
        });
    }

    // ============================================
    // CONFIG PARA PDF
    // ============================================
    private getConfig(): CalendarioConfig {
        const t = this.torneo();   // 👈 Leemos el signal del torneo
        return {
            torneo: {
                nombre: t?.nombre || 'Campeonato',
                anio: t?.anio || new Date().getFullYear(),
                cancha: 'GAFER SPORT'
            },
            logoUrl: this.logoUrl(),
            colorPrimario: '#000000',
            colorSecundario: '#f5f5f5'
        };
    }

    // ============================================
    // EXPORTAR PDF
    // ============================================
    async exportarCalendarioCompleto(): Promise<void> {
        if (this.partidos().length === 0) {
            this.errorMsg.set('No hay partidos para exportar');
            return;
        }

        try {
            await this.calendarioPdfService.generarCalendarioPDF(
                this.getConfig(),
                this.partidos()
            );
            this.mostrarExportar.set(false);
        } catch (err) {
            console.error(err);
            this.errorMsg.set('Error generando PDF');
        }
    }

    async exportarTodasJornadas(): Promise<void> {
        if (this.partidos().length === 0) {
            this.errorMsg.set('No hay partidos para exportar');
            return;
        }

        try {
            await this.calendarioPdfService.generarTodasJornadasPDF(
                this.getConfig(),
                this.partidos()
            );
            this.mostrarExportar.set(false);
        } catch (err) {
            console.error(err);
            this.errorMsg.set('Error generando PDF');
        }
    }

    async exportarJornada(jornada: number): Promise<void> {
        const partidosJornada = this.partidos().filter(p => p.jornada === jornada);
        if (partidosJornada.length === 0) {
            this.errorMsg.set(`No hay partidos en la jornada ${jornada}`);
            return;
        }

        try {
            await this.calendarioPdfService.generarJornadaPDF(
                this.getConfig(),
                this.partidos(),
                jornada
            );
        } catch (err) {
            console.error(err);
            this.errorMsg.set('Error generando PDF');
        }
    }

    // ============================================
    // ELIMINAR
    // ============================================
    eliminarPartido(id: number): void {
        if (!confirm('¿Eliminar este partido?')) return;

        this.partidosService.eliminar(id).subscribe({
            next: () => {
                this.mensaje.set('Partido eliminado');
                setTimeout(() => this.mensaje.set(''), 2000);
                this.cargar();
            },
            error: (err) => this.errorMsg.set(err?.error?.msg || 'Error')
        });
    }

    eliminarTodos(): void {
        if (!confirm('⚠️ ¿Eliminar TODOS los partidos del torneo?')) return;
        if (!confirm('Esta acción no se puede deshacer. ¿Estás seguro?')) return;

        this.partidosService.eliminarTodos(this.torneoId).subscribe({
            next: (resp) => {
                this.mensaje.set(resp.msg);
                this.cargar();
            },
            error: (err) => this.errorMsg.set(err?.error?.msg || 'Error')
        });
    }

    // ============================================
    // GETTERS
    // ============================================
    get jornadas(): number[] {
        const set = new Set<number>();
        this.partidos().forEach(p => {
            if (p.jornada) set.add(p.jornada);
        });
        return Array.from(set).sort((a, b) => a - b);
    }

    get partidosFiltrados(): Partido[] {
        const j = this.filtroJornada();
        if (!j) return this.partidos();
        return this.partidos().filter(p => p.jornada === j);
    }

    // ============================================
    // HELPERS
    // ============================================
    formatearHora(hora?: string): string {
        return hora ? hora.substring(0, 5) : '--:--';
    }

    formatearFecha(fecha?: string): string {
        if (!fecha) return 'Sin fecha';
        const [y, m, d] = fecha.split('-');
        return `${d}/${m}`;
    }

    getEstadoClass(estado?: string): string {
        return `estado-${estado || 'programado'}`;
    }
}