// components/torneos/tab-multas/tab-multas.component.ts
import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MultasService, MultaJugador, MultasResp } from '../../../../services/multas.service';
import { EquiposService, Equipo } from '../../../../services/equipos.service';
import { MultaDetalle, HistorialResp } from '../../../../services/multas.service';
import { ExportService, brandingDesdeTorneo, ReportBranding } from '../../../../services/export.service';
import { TorneosService } from '../../../../services/torneos.service';
import { ViewChild, ElementRef } from '@angular/core';

@Component({
  selector: 'app-tab-multas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tab-multas.component.html',
  styleUrl: './tab-multas.component.css'
})
export class TabMultasComponent implements OnInit {

  @Input() torneoId!: number;
  @ViewChild('tablaExport') tablaExport!: ElementRef<HTMLElement>;
  exportando = signal(false);
  branding: ReportBranding = {};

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
    private equiposService: EquiposService,
    private exportService: ExportService,
    private torneosService: TorneosService
  ) {}

  ngOnInit(): void {
    this.torneosService.obtener(this.torneoId).subscribe({
      next: (t: any) => { this.branding = brandingDesdeTorneo(t, 'TABLA DE MULTAS'); }
    });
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

  // en TabMultasComponent
  verHistorial = signal(false);
  historial = signal<MultaDetalle[]>([]);
  totalesHistorial = signal<HistorialResp['totales'] | null>(null);
  estadoFiltro = signal<string>('');

  cargarHistorial(): void {
    this.cargando.set(true);
    this.multasService.obtenerHistorial(this.torneoId, {
      equipoId: this.equipoFiltro() || undefined,
      estado: this.estadoFiltro() || undefined
    }).subscribe({
      next: (resp) => {
        this.historial.set(resp.historial);
        this.totalesHistorial.set(resp.totales);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.errorMsg.set(err?.error?.msg || 'Error cargando historial');
      }
    });
  }

  pagar(m: MultaJugador): void {
    if (!confirm(`¿Marcar como pagadas las multas de ${m.jugador}?`)) return;
    this.multasService.pagarJugador(this.torneoId, m.jugador_id).subscribe({
      next: () => this.cargar(),
      error: (err) => this.errorMsg.set(err?.error?.msg || 'Error')
    });
  }

  cancelar(m: MultaJugador): void {
    const motivo = prompt(`Motivo de cancelación para ${m.jugador}:`);
    if (motivo === null) return;
    this.multasService.cancelarJugador(this.torneoId, m.jugador_id, motivo).subscribe({
      next: () => this.cargar(),
      error: (err) => this.errorMsg.set(err?.error?.msg || 'Error')
    });
  }

  toggleHistorial(): void {
    const nuevo = !this.verHistorial();
    this.verHistorial.set(nuevo);
    if (nuevo) this.cargarHistorial();
  }

    formatearMoneda(monto: number): string {
      return `Q${Number(monto || 0).toFixed(2)}`;
    }

    async exportarPNG(): Promise<void> {
    if (!this.tablaExport?.nativeElement || this.cargando()) return;
    this.exportando.set(true);
    try {
      await this.exportService.exportarPNG(
        this.tablaExport.nativeElement,
        `multas_${this.torneoId}`,
        this.branding,
        1200
      );
    } catch (e: any) {
      this.errorMsg.set(e?.message || 'No se pudo exportar PNG');
    } finally { this.exportando.set(false); }
  }

  async exportarPDF(): Promise<void> {
    if (!this.tablaExport?.nativeElement || this.cargando()) return;
    this.exportando.set(true);
    try {
      await this.exportService.exportarPDF(
        this.tablaExport.nativeElement,
        `multas_${this.torneoId}`,
        this.branding,
        1200
      );
    } catch (e: any) {
      this.errorMsg.set(e?.message || 'No se pudo exportar PDF');
    } finally { this.exportando.set(false); }
  }
}