import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PagosService, PagosTorneoResp, PagoEquipoRow } from '../../../../services/pagos.service';
import { ExportService, brandingDesdeTorneo, ReportBranding } from '../../../../services/export.service';
import { TorneosService } from '../../../../services/torneos.service';
import { ViewChild, ElementRef } from '@angular/core';

@Component({
  selector: 'app-tab-pagos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tab-pagos.component.html',
  styleUrl: './tab-pagos.component.css'
})
export class TabPagosComponent implements OnInit {
  @Input() torneoId!: number;
  data = signal<PagosTorneoResp | null>(null);
  cargando = signal(true);
  errorMsg = signal('');
  mensaje = signal('');

  // form inline
  mostrarForm = signal(false);
  nuevoPago = { equipo_id: null as number | null, monto: 0, fecha: this.hoy(), metodo_pago: 'efectivo', referencia: '' };

  @ViewChild('tablaExport') tablaExport!: ElementRef<HTMLElement>;
  exportando = signal(false);
  branding: ReportBranding = {};

  constructor(
    private pagosService: PagosService,
    private exportService: ExportService,
    private torneosService: TorneosService
  
  ) {}

  ngOnInit(): void {
    this.torneosService.obtener(this.torneoId).subscribe({
      next: (t: any) => { this.branding = brandingDesdeTorneo(t, 'TABLA DE PAGOS'); }
    });
  }

  cargar(): void {
    this.cargando.set(true);
    this.pagosService.listarPorTorneo(this.torneoId).subscribe({
      next: (resp) => { this.data.set(resp); this.cargando.set(false); },
      error: (err) => { this.cargando.set(false); this.errorMsg.set(err?.error?.msg || 'Error'); }
    });
  }

  abrirForm(equipo?: PagoEquipoRow): void {
    this.nuevoPago = {
      equipo_id: equipo?.equipo_id || null,
      monto: equipo ? equipo.saldo : 0,
      fecha: this.hoy(),
      metodo_pago: 'efectivo',
      referencia: ''
    };
    this.mostrarForm.set(true);
  }

  guardarPago(): void {
    if (!this.nuevoPago.equipo_id || !this.nuevoPago.monto) return;
    this.pagosService.registrarPago({
      ...this.nuevoPago,
      torneo_id: this.torneoId
    }).subscribe({
      next: () => { this.mostrarForm.set(false); this.cargar(); },
      error: (err) => this.errorMsg.set(err?.error?.msg || 'Error')
    });
  }

  async exportarPNG(): Promise<void> {
    if (!this.tablaExport?.nativeElement || this.cargando()) return;
    this.exportando.set(true);
    try {
      await this.exportService.exportarPNG(
        this.tablaExport.nativeElement,
        `pagos_${this.torneoId}`,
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
        `posiciones_${this.torneoId}`,
        this.branding,
        1200
      );
    } catch (e: any) {
      this.errorMsg.set(e?.message || 'No se pudo exportar PDF');
    } finally { this.exportando.set(false); }
  }

  private hoy(): string { return new Date().toISOString().slice(0, 10); }

  formatearMoneda(m: any): string { return `Q${Number(m || 0).toFixed(2)}`; }
}