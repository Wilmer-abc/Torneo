// services/goleadores.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Goleador {
  jugador_id: number;
  jugador: string;
  dorsal?: number | null;
  posicion?: string | null;
  equipo_id: number;
  equipo: string;
  goles: number;
  partidos: number;
  rank: number;
}

@Injectable({ providedIn: 'root' })
export class GoleadoresService {

  private apiUrl = 'http://localhost:3000/api/goleadores';

  constructor(private http: HttpClient) {}

  obtenerGoleadores(torneoId: number, equipoId?: number): Observable<{ goleadores: Goleador[] }> {
    const url = equipoId
      ? `${this.apiUrl}/torneo/${torneoId}?equipoId=${equipoId}`
      : `${this.apiUrl}/torneo/${torneoId}`;
    return this.http.get<{ goleadores: Goleador[] }>(url);
  }

  recalcular(torneoId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/torneo/${torneoId}/recalcular`, {});
  }
}