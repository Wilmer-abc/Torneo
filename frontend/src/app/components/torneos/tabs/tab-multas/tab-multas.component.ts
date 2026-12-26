// components/torneos/tab-multas/tab-multas.component.ts
import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MultasService, MultaJugador, MultasResp } from '../../../../services/multas.service';
import { EquiposService, Equipo } from '../../../../services/equipos.service';

@Component({
  selector: 'app-tab-multas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tab-multas.component.html',
  styleUrl: './tab-multas.component.css'
})
export class TabMultasComponent implements OnInit {

  @Input() torneoId!: number;

  multas = signal<MultaJugador[]>([]);
  totales = signal<{ amarillas: number; rojas: number; monto: number }>({ amarillas: 0, rojas: 0, monto: 0 });
  torneo = signal<MultasResp['torneo'] | null>(null);

  equipos = signal<Equipo[]>([]);
  equipoFiltro = signal<number | null>(null);

  cargando = signal(true);
  errorMsg = signal('');
  recalcularLoading = signal(false);

  constructor(
    private multasService: MultasService,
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

    this.multasService.obtenerMultas(this.torneoId, eq).subscribe({
      next: (resp) => {
        this.torneo.set(resp.torneo);
        this.multas.set(resp.multas || []);
        this.totales.set(resp.totales || { amarillas: 0, rojas: 0, monto: 0 });
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.errorMsg.set(err?.error?.msg || 'Error cargando multas');
      }
    });
  }

  cambiarFiltroEquipo(valor: string): void {
    const id = valor ? Number(valor) : null;
    this.equipoFiltro.set(id);
    this.cargar();
  }

  recalcular(): void {
    if (!confirm('¿Recalcular las multas del torneo? Se regenerarán desde las tarjetas.')) return;
    this.recalcularLoading.set(true);
    this.multasService.recalcular(this.torneoId).subscribe({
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

  formatearMoneda(monto: number): string {
    return `Q${Number(monto || 0).toFixed(2)}`;
  }
}