// services/pagos.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface PagoEquipoRow {
  equipo_id: number;
  equipo: string;
  delegado?: string;
  telefono?: string;
  estado_inscripcion?: string;
  total_pagado: number;
  saldo: number;
  estado_pago: 'sin_pago' | 'parcial' | 'pagado' | 'exonerado';
  cantidad_pagos: number;
}

export interface PagosTorneoResp {
  torneo: { id: number; nombre: string; anio: number; costo_inscripcion: number };
  equipos: PagoEquipoRow[];
  totales: { costo_total: number; pagado: number; saldo: number };
}

@Injectable({ providedIn: 'root' })
export class PagosService {
  private apiUrl = 'http://localhost:3000/api/pagos';
  constructor(private http: HttpClient) {}

  listarPorTorneo(torneoId: number): Observable<PagosTorneoResp> {
    return this.http.get<PagosTorneoResp>(`${this.apiUrl}/torneo/${torneoId}`);
  }
  listarPorEquipo(equipoId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/equipo/${equipoId}`);
  }
  registrarPago(data: any): Observable<any> {
    return this.http.post(this.apiUrl, data);
  }
  anularPago(id: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}/anular`, {});
  }
}