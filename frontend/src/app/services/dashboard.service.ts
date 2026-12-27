// services/dashboard.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface DashboardResp {
  kpis: {
    torneosActivos: number;
    totalEquipos: number;
    equiposPendientes: number;
    partidosPendientes: number;
    arbitrosActivos: number;
    arbitrosPendientes: number;
    multasTotales: number;
    reservacionesHoy: number;
    reservacionesPendientes: number;
    ingresosReservacionesMes: number;
  };
  torneosActivos: any[];
  equipoAdmin: any[];
  proximosPartidos: any[];
  proximasReservaciones: any[];
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private apiUrl = 'http://localhost:3000/api/dashboard';
  constructor(private http: HttpClient) {}
  obtener(): Observable<DashboardResp> {
    return this.http.get<DashboardResp>(this.apiUrl);
  }
}