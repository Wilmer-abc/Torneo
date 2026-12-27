// components/dashboard/admin/admin.component.ts
import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardService, DashboardResp } from '../../../services/dashboard.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css'
})
export class AdminComponent implements OnInit {

  data = signal<DashboardResp | null>(null);
  cargando = signal(true);
  errorMsg = signal('');
  userName = '';

  constructor(private dashboardService: DashboardService) {
    const user = JSON.parse(sessionStorage.getItem('usuario') || '{}');
    this.userName = user.nombre || 'Admin';
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.dashboardService.obtener().subscribe({
      next: (resp) => {
        this.data.set(resp);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.errorMsg.set(err?.error?.msg || 'Error cargando dashboard');
      }
    });
  }

  formatearFecha(fecha?: string): string {
    if (!fecha) return 'Sin fecha';
    const [y, m, d] = fecha.split('-');
    return `${d}/${m}/${y}`;
  }

  formatearMoneda(monto: number): string {
    return `Q${Number(monto || 0).toFixed(2)}`;
  }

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
}