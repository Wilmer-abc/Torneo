import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TorneosService, Torneo } from '../../../services/torneos.service';

@Component({
    selector: 'app-lista-torneos',
    standalone: true,
    imports: [CommonModule, RouterLink],
    templateUrl: './lista-torneos.component.html',
    styleUrl: './lista-torneos.component.css'
})
export class ListaTorneosComponent implements OnInit {

    torneos = signal<Torneo[]>([]);
    cargando = signal(true);

    constructor(private torneosService: TorneosService) {}

    ngOnInit(): void {
        this.cargar();
    }

    cargar(): void {
        this.cargando.set(true);
        this.torneosService.listar().subscribe({
            next: (data) => {
                this.torneos.set(data);
                this.cargando.set(false);
            },
            error: () => this.cargando.set(false)
        });
    }

    // Helpers
    getEstadoLabel(estado?: string): string {
        const map: any = {
            'inscripcion': '📝 Inscripción',
            'en_curso': '🟢 En curso',
            'finalizado': '🏁 Finalizado',
            'cancelado': '❌ Cancelado'
        };
        return map[estado || 'inscripcion'] || estado || '';
    }

    getEstadoClass(estado?: string): string {
        return `estado-${estado || 'inscripcion'}`;
    }

    formatearFecha(fecha?: string): string {
        if (!fecha) return 'Sin definir';
        const [y, m, d] = fecha.split('-');
        return `${d}/${m}/${y}`;
    }
}