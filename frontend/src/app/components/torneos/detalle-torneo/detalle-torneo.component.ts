// detalle-torneo.component.ts
import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TorneosService, Torneo } from '../../../services/torneos.service';
import { InscripcionesService } from '../../../services/inscripciones.service';
import { TabEquiposComponent } from '../tabs/tab-equipos/tab-equipos.component';
import { TabHorariosComponent } from '../tabs/tab-horarios/tab-horarios.component';
import { TabPartidosComponent } from '../tabs/tab-partidos/tab-partidos.component';
import { TabArbitrosComponent } from '../tabs/tab-arbitros/tab-arbitros.component';
import { TabPosicionesComponent } from '../tabs/tab-posiciones/tab-posiciones.component';
import { TabGoleadoresComponent } from '../tabs/tab-goleadores/tab-goleadores.component';
import { TabMultasComponent } from '../tabs/tab-multas/tab-multas.component';
import { TabPagosComponent } from '../tabs/tab-pagos/tab-pagos.component';

@Component({
    selector: 'app-detalle-torneo',
    standalone: true,
    imports: [CommonModule, RouterLink, TabEquiposComponent, 
        TabPartidosComponent, TabHorariosComponent, TabArbitrosComponent, 
        TabPosicionesComponent, TabGoleadoresComponent, TabMultasComponent, TabPagosComponent],
    templateUrl: './detalle-torneo.component.html',
    styleUrl: './detalle-torneo.component.css'
})
export class DetalleTorneoComponent implements OnInit {

    torneo = signal<Torneo | null>(null);
    inscripcion = signal<any>(null);
    tabActivo = signal<string>('equipos');
    cargando = signal(true);
    errorMsg = signal('');
    codigoCopiado = signal(false);

    tabs = [
        { id: 'arbitros', label: 'Árbitros', icon: '👨‍⚖️' },
        { id: 'equipos', label: 'Equipos', icon: '👥' },
        { id: 'horarios', label: 'Horarios', icon: '🕐' },
        { id: 'partidos', label: 'Partidos', icon: '⚽' },
        { id: 'posiciones', label: 'Posiciones', icon: '📊' },
        { id: 'goleadores', label: 'Goleadores', icon: '🥇' },
        { id: 'eliminatorias', label: 'Eliminatorias', icon: '🏆' },
        { id: 'multas', label: 'Multas', icon: '💰' },
        { id: 'pagos', label: 'Pagos', icon: '💰' }
    ];

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private torneosService: TorneosService,
        private inscripcionesService: InscripcionesService
    ) {}

    ngOnInit(): void {
        const id = this.route.snapshot.paramMap.get('id');
        if (id) {
            this.cargarTorneo(+id);
        }
    }

    cargarTorneo(id: number): void {
        this.cargando.set(true);
        this.torneosService.obtener(id).subscribe({
            next: (t) => {
                this.torneo.set(t);
                this.cargando.set(false);
            },
            error: () => {
                this.errorMsg.set('Torneo no encontrado');
                this.cargando.set(false);
            }
        });
    }

    generarCodigo(): void {
        const t = this.torneo();
        if (!t) return;

        this.inscripcionesService.generarCodigo(t.id!).subscribe({
            next: (resp) => {
                this.inscripcion.set(resp.inscripcion);
            },
            error: (err) => this.errorMsg.set(err?.error?.msg || 'Error')
        });
    }

    getLinkInscripcion(): string {
        const ins = this.inscripcion();
        if (!ins) return '';
        return `${window.location.origin}/inscripcion/${ins.codigo}`;
    }

    copiarLink(): void {
        const link = this.getLinkInscripcion();
        navigator.clipboard.writeText(link).then(() => {
            this.codigoCopiado.set(true);
            setTimeout(() => this.codigoCopiado.set(false), 2000);
        });
    }

    compartirWhatsApp(): void {
        const link = this.getLinkInscripcion();
        const texto = encodeURIComponent(
            `¡Inscríbete en el torneo ${this.torneo()?.nombre}! ${link}`
        );
        window.open(`https://wa.me/?text=${texto}`, '_blank');
    }

    getEstadoLabel(estado?: string): string {
        const map: any = {
            'inscripcion': '📝 Inscripción',
            'en_curso': '🟢 En curso',
            'finalizado': '🏁 Finalizado',
            'cancelado': '❌ Cancelado'
        };
        return map[estado || 'inscripcion'] || '';
    }
}