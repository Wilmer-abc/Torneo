// lista-torneos.component.ts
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

  // Estado del modal de confirmación
  torneoAEliminar = signal<Torneo | null>(null);
  eliminando = signal(false);
  errorMsg = signal('');
  mensaje = signal('');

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

  // Abre el modal
  pedirEliminar(t: Torneo, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.errorMsg.set('');
    this.torneoAEliminar.set(t);
  }

  cancelarEliminar(): void {
    if (this.eliminando()) return;
    this.torneoAEliminar.set(null);
  }

  confirmarEliminar(): void {
    const t = this.torneoAEliminar();
    if (!t || t.id === undefined) return;

    this.eliminando.set(true);
    this.errorMsg.set('');

    this.torneosService.eliminar(t.id).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.torneoAEliminar.set(null);
        this.torneos.set(this.torneos().filter(x => x.id !== t.id));
        this.mostrarMensaje(`🗑️ Torneo "${t.nombre}" eliminado`);
      },
      error: (err: any) => {
        this.eliminando.set(false);
        this.errorMsg.set(err?.error?.msg || 'No se pudo eliminar el torneo');
      }
    });
  }

  private mostrarMensaje(msg: string): void {
    this.mensaje.set(msg);
    setTimeout(() => this.mensaje.set(''), 3000);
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