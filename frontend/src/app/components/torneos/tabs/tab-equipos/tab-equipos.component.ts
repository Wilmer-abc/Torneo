import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EquiposService, Equipo } from '../../../../services/equipos.service';

@Component({
    selector: 'app-tab-equipos',
    standalone: true,
    imports: [CommonModule, RouterLink],
    templateUrl: './tab-equipos.component.html',
    styleUrl: './tab-equipos.component.css'
})
export class TabEquiposComponent implements OnInit {

    @Input() torneoId!: number;

    equipos = signal<Equipo[]>([]);
    filtro = signal<string>('todos');
    cargando = signal(true);
    mensaje = signal('');
    errorMsg = signal('');

    constructor(private equiposService: EquiposService) {}

    ngOnInit(): void {
        if (this.torneoId) {
            this.cargar();
        }
    }

    cargar(): void {
        this.cargando.set(true);
        this.equiposService.listarPorTorneo(this.torneoId).subscribe({
            next: (data) => {
                this.equipos.set(data);
                this.cargando.set(false);
            },
            error: () => this.cargando.set(false)
        });
    }

    get equiposFiltrados(): Equipo[] {
        const f = this.filtro();
        if (f === 'todos') return this.equipos();
        return this.equipos().filter(e => e.estado_inscripcion === f);
    }

    get totalPendientes(): number {
        return this.equipos().filter(e => e.estado_inscripcion === 'pendiente').length;
    }

    get totalAprobados(): number {
        return this.equipos().filter(e => e.estado_inscripcion === 'aprobado').length;
    }

    aprobar(equipo: Equipo): void {
        if (!confirm(`¿Aprobar al equipo "${equipo.nombre}"?`)) return;
        this.cambiarEstado(equipo, 'aprobado');
    }

    rechazar(equipo: Equipo): void {
        const motivo = prompt(`Motivo de rechazo para "${equipo.nombre}":`);
        if (motivo === null) return;
        this.cambiarEstado(equipo, 'rechazado', motivo);
    }

    private cambiarEstado(equipo: Equipo, estado: string, observaciones?: string): void {
        this.equiposService.cambiarEstado(equipo.id!, estado, observaciones).subscribe({
            next: () => {
                this.mensaje.set(`Equipo ${equipo.nombre} → ${estado}`);
                setTimeout(() => this.mensaje.set(''), 3000);
                this.cargar();
            },
            error: (err) => this.errorMsg.set(err?.error?.msg || 'Error')
        });
    }

    eliminar(equipo: Equipo): void {
        if (!confirm(`⚠️ ¿Eliminar el equipo "${equipo.nombre}"?`)) return;

        this.equiposService.eliminar(equipo.id!).subscribe({
            next: () => {
                this.mensaje.set('Equipo eliminado');
                this.cargar();
            },
            error: (err) => this.errorMsg.set(err?.error?.msg || 'Error')
        });
    }
}