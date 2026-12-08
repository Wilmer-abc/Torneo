import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ArbitrosService, Arbitro } from '../../../../services/arbitros.service';
import { PartidosService, Partido } from '../../../../services/partidos.service';

@Component({
    selector: 'app-tab-arbitros',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './tab-arbitros.component.html',
    styleUrl: './tab-arbitros.component.css'
})
export class TabArbitrosComponent implements OnInit {

    @Input() torneoId!: number;

    arbitros = signal<Arbitro[]>([]);
    partidos = signal<Partido[]>([]);
    cargando = signal(true);
    mensaje = signal('');
    errorMsg = signal('');

    constructor(
        private arbitrosService: ArbitrosService,
        private partidosService: PartidosService
    ) {}

    ngOnInit(): void {
        if (this.torneoId) {
            this.cargar();
        }
    }

    cargar(): void {
        this.cargando.set(true);

        this.arbitrosService.listar().subscribe({
            next: (data) => {
                this.arbitros.set(data);
                this.cargarPartidos();
            },
            error: () => {
                this.cargando.set(false);
            }
        });
    }

    cargarPartidos(): void {
        this.partidosService.listarPorTorneo(this.torneoId).subscribe({
            next: (data) => {
                this.partidos.set(data);
                this.cargando.set(false);
            },
            error: () => this.cargando.set(false)
        });
    }

    asignarArbitro(partido: Partido, arbitroId: number): void {
        if (!arbitroId) return;

        this.partidosService.asignarArbitro(partido.id!, arbitroId).subscribe({
            next: () => {
                this.mensaje.set('✅ Árbitro asignado');
                setTimeout(() => this.mensaje.set(''), 2000);
                this.cargarPartidos();
            },
            error: (err) => this.errorMsg.set(err?.error?.msg || 'Error')
        });
    }

    formatearHora(hora?: string): string {
        return hora ? hora.substring(0, 5) : '--:--';
    }

    formatearFecha(fecha?: string): string {
        if (!fecha) return 'Sin fecha';
        const [y, m, d] = fecha.split('-');
        return `${d}/${m}/${y}`;
    }

    getPartidosSinArbitro(): number {
        return this.partidos().filter(p => !p.arbitro_id).length;
    }

    getArbitrosAsignados(): number {
        const set = new Set<number>();
        this.partidos().forEach(p => {
            if (p.arbitro_id) set.add(p.arbitro_id);
        });
        return set.size;
    }
}