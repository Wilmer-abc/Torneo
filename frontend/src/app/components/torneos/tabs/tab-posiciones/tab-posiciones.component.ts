// components/torneos/tab-posiciones/tab-posiciones.component.ts
import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PosicionesService, FilaPosicion } from '../../../../services/posiciones.service';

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

  constructor(private posicionesService: PosicionesService) {}

  ngOnInit(): void {
    if (this.torneoId) this.cargar();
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