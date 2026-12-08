import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ActasService } from '../../../services/actas.service';

@Component({
    selector: 'app-acta-partido',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterLink],
    templateUrl: './acta-partido.component.html',
    styleUrl: './acta-partido.component.css'
})
export class ActaPartidoComponent implements OnInit {

    partidoId = signal<number>(0);
    data = signal<any>(null);
    cargando = signal(true);
    procesando = signal(false);
    errorMsg = signal('');
    mensaje = signal('');

    // Modal nuevo gol
    mostrarModalGol = signal(false);
    golEquipo = signal<number | null>(null);
    golJugador = signal<number | null>(null);
    golMinuto = signal<number>(1);

    // Modal nueva tarjeta
    mostrarModalTarjeta = signal(false);
    tarjetaEquipo = signal<number | null>(null);
    tarjetaJugador = signal<number | null>(null);
    tarjetaTipo = signal<string>('amarilla');
    tarjetaMinuto = signal<number>(1);

    // Cerrar acta
    mostrarModalCerrar = signal(false);
    observaciones = signal('');

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private actasService: ActasService
    ) {}

    ngOnInit(): void {
        const id = this.route.snapshot.paramMap.get('id');
        if (id) {
            this.partidoId.set(+id);
            this.cargar();
        }
    }

    cargar(): void {
        this.cargando.set(true);
        this.actasService.obtenerActa(this.partidoId()).subscribe({
            next: (data) => {
                this.data.set(data);
                this.cargando.set(false);
            },
            error: (err) => {
                this.errorMsg.set(err?.error?.msg || 'Error cargando acta');
                this.cargando.set(false);
            }
        });
    }

    // ============================================
    // INICIAR PARTIDO
    // ============================================
    iniciarPartido(): void {
        if (!confirm('¿Iniciar el partido?')) return;

        this.procesando.set(true);
        this.actasService.iniciarPartido(this.partidoId()).subscribe({
            next: () => {
                this.mensaje.set('⚽ Partido iniciado');
                setTimeout(() => this.mensaje.set(''), 3000);
                this.cargar();
                this.procesando.set(false);
            },
            error: (err) => {
                this.errorMsg.set(err?.error?.msg || 'Error');
                this.procesando.set(false);
            }
        });
    }

    // ============================================
    // GOLES
    // ============================================
    abrirModalGol(equipoId: number): void {
        this.golEquipo.set(equipoId);
        this.golJugador.set(null);
        this.golMinuto.set(1);
        this.mostrarModalGol.set(true);
    }

    confirmarGol(): void {
        if (!this.golJugador()) {
            this.errorMsg.set('Selecciona un jugador');
            return;
        }

        this.procesando.set(true);
        this.actasService.registrarGol(this.partidoId(), {
            jugador_id: this.golJugador()!,
            equipo_id: this.golEquipo()!,
            minuto: this.golMinuto()
        }).subscribe({
            next: () => {
                this.mensaje.set('⚽ Gol registrado');
                setTimeout(() => this.mensaje.set(''), 2000);
                this.mostrarModalGol.set(false);
                this.cargar();
                this.procesando.set(false);
            },
            error: (err) => {
                this.errorMsg.set(err?.error?.msg || 'Error');
                this.procesando.set(false);
            }
        });
    }

    eliminarGol(id: number): void {
        if (!confirm('¿Eliminar este gol?')) return;

        this.actasService.eliminarGol(id).subscribe({
            next: () => {
                this.mensaje.set('Gol eliminado');
                this.cargar();
            },
            error: (err) => this.errorMsg.set(err?.error?.msg || 'Error')
        });
    }

    // ============================================
    // TARJETAS
    // ============================================
    abrirModalTarjeta(equipoId: number, tipo: string): void {
        this.tarjetaEquipo.set(equipoId);
        this.tarjetaJugador.set(null);
        this.tarjetaTipo.set(tipo);
        this.tarjetaMinuto.set(1);
        this.mostrarModalTarjeta.set(true);
    }

    confirmarTarjeta(): void {
        if (!this.tarjetaJugador()) {
            this.errorMsg.set('Selecciona un jugador');
            return;
        }

        this.procesando.set(true);
        this.actasService.registrarTarjeta(this.partidoId(), {
            jugador_id: this.tarjetaJugador()!,
            equipo_id: this.tarjetaEquipo()!,
            tipo: this.tarjetaTipo(),
            minuto: this.tarjetaMinuto()
        }).subscribe({
            next: () => {
                this.mensaje.set('🟨 Tarjeta registrada');
                setTimeout(() => this.mensaje.set(''), 2000);
                this.mostrarModalTarjeta.set(false);
                this.cargar();
                this.procesando.set(false);
            },
            error: (err) => {
                this.errorMsg.set(err?.error?.msg || 'Error');
                this.procesando.set(false);
            }
        });
    }

    eliminarTarjeta(id: number): void {
        if (!confirm('¿Eliminar esta tarjeta?')) return;

        this.actasService.eliminarTarjeta(id).subscribe({
            next: () => {
                this.mensaje.set('Tarjeta eliminada');
                this.cargar();
            },
            error: (err) => this.errorMsg.set(err?.error?.msg || 'Error')
        });
    }

    // ============================================
    // CERRAR ACTA
    // ============================================
    abrirModalCerrar(): void {
        this.observaciones.set('');
        this.mostrarModalCerrar.set(true);
    }

    confirmarCerrar(): void {
        if (!confirm('⚠️ ¿Cerrar el acta? Esta acción no se puede deshacer.')) return;

        this.procesando.set(true);
        this.actasService.cerrarActa(this.partidoId(), this.observaciones()).subscribe({
            next: () => {
                this.mensaje.set('✅ Acta cerrada');
                this.mostrarModalCerrar.set(false);
                setTimeout(() => this.router.navigate(['/arbitro']), 1500);
            },
            error: (err) => {
                this.errorMsg.set(err?.error?.msg || 'Error');
                this.procesando.set(false);
            }
        });
    }

    // ============================================
    // HELPERS
    // ============================================
    getJugadores(equipoId: number | null): any[] {
        if (!equipoId || !this.data()) return [];
        if (equipoId === this.data().partido.equipo_local) {
            return this.data().jugadoresLocal;
        }
        return this.data().jugadoresVisitante;
    }

    getGolesEquipo(equipoId: number): any[] {
        if (!this.data()) return [];
        return this.data().goles.filter((g: any) => g.equipo_id === equipoId);
    }

    getTarjetasEquipo(equipoId: number): any[] {
        if (!this.data()) return [];
        return this.data().tarjetas.filter((t: any) => t.equipo_id === equipoId);
    }

    formatearHora(hora?: string): string {
        return hora ? hora.substring(0, 5) : '--:--';
    }

    formatearFecha(fecha?: string): string {
        if (!fecha) return 'Sin fecha';
        const [y, m, d] = fecha.split('-');
        return `${d}/${m}/${y}`;
    }
}