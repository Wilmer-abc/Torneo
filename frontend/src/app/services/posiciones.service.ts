// services/posiciones.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface FilaPosicion {
  equipo_id: number;
  nombre: string;
  logo?: string | null;
  pj: number;
  pg: number;
  pe: number;
  pp: number;
  gf: number;
  gc: number;
  dg: number;
  puntos: number;
  forma: ('G' | 'E' | 'P')[];
}

@Injectable({ providedIn: 'root' })
export class PosicionesService {

  private apiUrl = 'http://localhost:3000/api/posiciones';

  constructor(private http: HttpClient) {}

  obtenerTabla(torneoId: number): Observable<{ tabla: FilaPosicion[] }> {
    return this.http.get<{ tabla: FilaPosicion[] }>(`${this.apiUrl}/torneo/${torneoId}`);
  }

  recalcular(torneoId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/torneo/${torneoId}/recalcular`, {});
  }
}