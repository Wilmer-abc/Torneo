import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ArbitrosService } from '../../../services/arbitros.service';

@Component({
    selector: 'app-mis-partidos',
    standalone: true,
    imports: [CommonModule, RouterLink],
    templateUrl: './mis-partidos.component.html',
    styleUrl: './mis-partidos.component.css'
})
export class MisPartidosComponent implements OnInit {

    partidos = signal<any[]>([]);
    filtro = signal<'todos' | 'pendiente' | 'en_curso' | 'finalizado'>('todos');
    cargando = signal(true);
    errorMsg = signal('');

    constructor(private arbitrosService: ArbitrosService) {}

    ngOnInit(): void {
        this.cargar();
    }

    cargar(): void {
        this.cargando.set(true);
        this.arbitrosService.misPartidos().subscribe({
            next: (data) => {
                this.partidos.set(data);
                this.cargando.set(false);
            },
            error: (err) => {
                this.errorMsg.set(err?.error?.msg || 'Error');
                this.cargando.set(false);
            }
        });
    }

    get partidosFiltrados(): any[] {
        const f = this.filtro();
        if (f === 'todos') return this.partidos();

        if (f === 'pendiente') {
            return this.partidos().filter(p => p.estado === 'programado');
        }
        return this.partidos().filter(p => p.estado === f);
    }

    get totalPendientes(): number {
        return this.partidos().filter(p => p.estado === 'programado').length;
    }

    get totalEnCurso(): number {
        return this.partidos().filter(p => p.estado === 'en_curso').length;
    }

    get totalFinalizados(): number {
        return this.partidos().filter(p => p.estado === 'finalizado').length;
    }

    formatearFecha(fecha?: string): string {
        if (!fecha) return 'Sin fecha';
        const [y, m, d] = fecha.split('-');
        return `${d}/${m}/${y}`;
    }

    formatearHora(hora?: string): string {
        return hora ? hora.substring(0, 5) : '--:--';
    }

    getEstadoLabel(estado: string): string {
        const map: any = {
            'programado': '⏳ Programado',
            'en_curso': '🟢 En curso',
            'finalizado': '✅ Finalizado',
            'cancelado': '❌ Cancelado',
            'suspendido': '⚠️ Suspendido'
        };
        return map[estado] || estado;
    }
}