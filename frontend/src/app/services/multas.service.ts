// services/multas.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface MultaJugador {
  jugador_id: number;
  jugador: string;
  dorsal?: number | null;
  equipo_id: number;
  equipo: string;
  amarillas: number;
  rojas: number;
  monto_amarillas: number;
  monto_rojas: number;
  total: number;
}

export interface MultaDetalle {
  multa_id: number;
  tipo: string;
  monto: number;
  estado: string;
  fecha_pago?: string | null;
  fecha_cancelacion?: string | null;
  motivo_cancelacion?: string | null;
  jugador_id: number;
  jugador: string;
  dorsal?: number | null;
  equipo_id: number;
  equipo: string;
  partido_id: number;
  partido_fecha?: string;
  jornada?: number;
  fase?: string;
  local: string;
  visitante: string;
}

export interface MultasResp {
  torneo: { id: number; nombre: string; anio: number; multa_amarilla: number; multa_roja: number; };
  multas: MultaJugador[];
  totales: { amarillas: number; rojas: number; monto: number; };
}

export interface HistorialResp {
  torneo: MultasResp['torneo'];
  totales: {
    total: number; monto_total: number;
    pendientes: number; monto_pendiente: number;
    pagadas: number; monto_pagado: number;
    canceladas: number; monto_cancelado: number;
  };
  historial: MultaDetalle[];
}

@Injectable({ providedIn: 'root' })
export class MultasService {
  private apiUrl = 'http://localhost:3000/api/multas';
  constructor(private http: HttpClient) {}

  obtenerMultas(torneoId: number, equipoId?: number): Observable<MultasResp> {
    const url = equipoId ? `${this.apiUrl}/torneo/${torneoId}?equipoId=${equipoId}` : `${this.apiUrl}/torneo/${torneoId}`;
    return this.http.get<MultasResp>(url);
  }

  obtenerHistorial(torneoId: number, filtros?: { equipoId?: number; estado?: string }): Observable<HistorialResp> {
    let params = '';
    if (filtros?.equipoId) params += `equipoId=${filtros.equipoId}`;
    if (filtros?.estado) params += `${params ? '&' : ''}estado=${filtros.estado}`;
    const url = `${this.apiUrl}/torneo/${torneoId}/historial${params ? '?' + params : ''}`;
    return this.http.get<HistorialResp>(url);
  }

  recalcular(torneoId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/torneo/${torneoId}/recalcular`, {});
  }

  pagarJugador(torneoId: number, jugadorId: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/torneo/${torneoId}/jugador/${jugadorId}/pagar`, {});
  }

  cancelarJugador(torneoId: number, jugadorId: number, motivo?: string): Observable<any> {
    return this.http.patch(`${this.apiUrl}/torneo/${torneoId}/jugador/${jugadorId}/cancelar`, { motivo });
  }
}