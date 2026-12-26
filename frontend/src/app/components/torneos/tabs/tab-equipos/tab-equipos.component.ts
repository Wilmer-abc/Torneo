// tab-equipos.component.ts
import { Component, Input, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EquiposService, Equipo } from '../../../../services/equipos.service';

@Component({
  selector: 'app-tab-equipos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './tab-equipos.component.html',
  styleUrl: './tab-equipos.component.css'
})
export class TabEquiposComponent implements OnInit {

  @Input() torneoId!: number;

  equipos = signal<Equipo[]>([]);
  filtro = signal<string>('todos');
  busqueda = signal<string>('');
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

  // 🔍 Normaliza para buscar sin distinguir mayúsculas/acentos
  private normalizar(texto: string): string {
    return (texto || '')
      .toString()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  // 🔍 Filtrado combinado: estado + búsqueda
  get equiposFiltrados(): Equipo[] {
    const f = this.filtro();
    const q = this.normalizar(this.busqueda().trim());

    return this.equipos().filter(e => {
      // 1. Filtro por estado
      if (f !== 'todos' && e.estado_inscripcion !== f) return false;

      // 2. Filtro por búsqueda
      if (!q) return true;

      const campos = [
        e.nombre,
        e.delegado,
        e.capitan,
        e.telefono
      ].map(x => this.normalizar(x || ''));

      return campos.some(c => c.includes(q));
    });
  }

  setBusqueda(valor: string): void {
    this.busqueda.set(valor);
  }

  limpiarBusqueda(): void {
    this.busqueda.set('');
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