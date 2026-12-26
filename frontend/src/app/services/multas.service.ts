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

export interface MultasResp {
  torneo: {
    id: number;
    nombre: string;
    anio: number;
    multa_amarilla: number;
    multa_roja: number;
  };
  multas: MultaJugador[];
  totales: { amarillas: number; rojas: number; monto: number };
}

@Injectable({ providedIn: 'root' })
export class MultasService {

  private apiUrl = 'http://localhost:3000/api/multas';

  constructor(private http: HttpClient) {}

  obtenerMultas(torneoId: number, equipoId?: number): Observable<MultasResp> {
    const url = equipoId
      ? `${this.apiUrl}/torneo/${torneoId}?equipoId=${equipoId}`
      : `${this.apiUrl}/torneo/${torneoId}`;
    return this.http.get<MultasResp>(url);
  }

  recalcular(torneoId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/torneo/${torneoId}/recalcular`, {});
  }

  marcarPagada(id: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}/pagar`, {});
  }
}