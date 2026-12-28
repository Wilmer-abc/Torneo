// components/torneos/tab-posiciones/tab-posiciones.component.ts
import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PosicionesService, FilaPosicion } from '../../../../services/posiciones.service';
import { ExportService, brandingDesdeTorneo, ReportBranding } from '../../../../services/export.service';
import { TorneosService } from '../../../../services/torneos.service';
import { ViewChild, ElementRef } from '@angular/core';

@Component({
  selector: 'app-tab-posiciones',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './tab-posiciones.component.html',
  styleUrl: './tab-posiciones.component.css'
})


export class TabPosicionesComponent implements OnInit {

  @Input() torneoId!: number;

  tabla = signal<FilaPosicion[]>([]);
  cargando = signal(true);
  errorMsg = signal('');
  recalcularLoading = signal(false);


    @ViewChild('tablaExport') tablaExport!: ElementRef<HTMLElement>;
    exportando = signal(false);
    branding: ReportBranding = {};
  constructor(private posicionesService: PosicionesService, private exportService: ExportService, private torneosService: TorneosService) {}

  ngOnInit(): void {
    this.torneosService.obtener(this.torneoId).subscribe({
      next: (t: any) => { this.branding = brandingDesdeTorneo(t, 'TABLA DE POSICIONES'); }
    });
  }

  async exportarPNG(): Promise<void> {
    if (!this.tablaExport?.nativeElement || this.cargando()) return;
    this.exportando.set(true);
    try {
      await this.exportService.exportarPNG(
        this.tablaExport.nativeElement,
        `posiciones_${this.torneoId}`,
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

  cargar(): void {
    this.cargando.set(true);
    this.errorMsg.set('');
    this.posicionesService.obtenerTabla(this.torneoId).subscribe({
      next: (resp) => {
        this.tabla.set(resp.tabla || []);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.errorMsg.set(err?.error?.msg || 'Error cargando posiciones');
      }
    });
  }

  recalcular(): void {
    if (!confirm('¿Recalcular la tabla de posiciones?')) return;
    this.recalcularLoading.set(true);
    this.posicionesService.recalcular(this.torneoId).subscribe({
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

  getPosicionClass(index: number): string {
    if (index === 0) return 'pos-1';
    if (index === 1) return 'pos-2';
    if (index === 2) return 'pos-3';
    return '';
  }

  getFormaClass(f: string): string {
    return f === 'G' ? 'forma-g' : f === 'E' ? 'forma-e' : 'forma-p';
  }
}