// torneos.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Torneo {
  id?: number;
  nombre: string;
  anio: number;
  fecha_inicio?: string;
  fecha_fin?: string;
  costo_inscripcion?: number;
  multa_amarilla?: number;
  multa_roja?: number;
  estado?: string;
  total_equipos?: number;
  // Branding
  logo_url?: string | null;
  color_primario?: string;
  color_secundario?: string;
  watermark_url?: string | null;
  titulo_reporte?: string | null;
  subtitulo_reporte?: string | null;
  adminId?: number;
}

@Injectable({ providedIn: 'root' })
export class TorneosService {

    private apiUrl = 'http://localhost:3000/api/torneos';

    constructor(private http: HttpClient) {}

    listar(): Observable<Torneo[]> {
        return this.http.get<Torneo[]>(this.apiUrl);
    }

    obtener(id: number): Observable<Torneo> {
        return this.http.get<Torneo>(`${this.apiUrl}/${id}`);
    }

    crear(data: Torneo): Observable<any> {
        return this.http.post(this.apiUrl, data);
    }

    actualizar(id: number, data: Torneo): Observable<any> {
        return this.http.put(`${this.apiUrl}/${id}`, data);
    }

    cambiarEstado(id: number, estado: string): Observable<any> {
        return this.http.patch(`${this.apiUrl}/${id}/estado`, { estado });
    }

    eliminar(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
    }
}