// components/torneos/tab-goleadores/tab-goleadores.component.ts
import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GoleadoresService, Goleador } from '../../../../services/goleadores.service';
import { EquiposService, Equipo } from '../../../../services/equipos.service';

@Component({
  selector: 'app-tab-goleadores',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tab-goleadores.component.html',
  styleUrl: './tab-goleadores.component.css'
})
export class TabGoleadoresComponent implements OnInit {

  @Input() torneoId!: number;

  goleadores = signal<Goleador[]>([]);
  equipos = signal<Equipo[]>([]);
  equipoFiltro = signal<number | null>(null);

  cargando = signal(true);
  errorMsg = signal('');
  recalcularLoading = signal(false);

  constructor(
    private goleadoresService: GoleadoresService,
    private equiposService: EquiposService
  ) {}

  ngOnInit(): void {
    if (this.torneoId) {
      this.cargarEquipos();
      this.cargar();
    }
  }

  cargarEquipos(): void {
    this.equiposService.listarPorTorneo(this.torneoId).subscribe({
      next: (data) => this.equipos.set(data),
      error: () => {}
    });
  }

  cargar(): void {
    this.cargando.set(true);
    this.errorMsg.set('');
    const eq = this.equipoFiltro() || undefined;

    this.goleadoresService.obtenerGoleadores(this.torneoId, eq).subscribe({
      next: (resp) => {
        this.goleadores.set(resp.goleadores || []);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.errorMsg.set(err?.error?.msg || 'Error cargando goleadores');
      }
    });
  }

  cambiarFiltroEquipo(valor: string): void {
    const id = valor ? Number(valor) : null;
    this.equipoFiltro.set(id);
    this.cargar();
  }

  recalcular(): void {
    if (!confirm('¿Recalcular la tabla de goleadores?')) return;
    this.recalcularLoading.set(true);
    this.goleadoresService.recalcular(this.torneoId).subscribe({
      next: () => {
        this.recalcularLoading.set(false);
        this.cargar();
      },
      error: (err) => {
        this.recalcularLoading.set(false);
        this.errorMsg.set(err?.error?.msg || 'Error recalculando');
      }
    });
  }

  getRankClass(rank: number): string {
    if (rank === 1) return 'rank-1';
    if (rank === 2) return 'rank-2';
    if (rank === 3) return 'rank-3';
    return '';
  }
}