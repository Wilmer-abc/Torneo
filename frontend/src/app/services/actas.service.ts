import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ActasService {

    private apiUrl = 'http://localhost:3000/api/actas';

    constructor(private http: HttpClient) {}

    obtenerActa(partidoId: number): Observable<any> {
        return this.http.get<any>(`${this.apiUrl}/partido/${partidoId}`);
    }

    iniciarPartido(partidoId: number): Observable<any> {
        return this.http.patch(`${this.apiUrl}/partido/${partidoId}/iniciar`, {});
    }

    cerrarActa(partidoId: number, observaciones?: string): Observable<any> {
        return this.http.patch(`${this.apiUrl}/partido/${partidoId}/cerrar`, { observaciones });
    }

    registrarGol(partidoId: number, data: { jugador_id: number; equipo_id: number; minuto: number }): Observable<any> {
        return this.http.post(`${this.apiUrl}/partido/${partidoId}/goles`, data);
    }

    eliminarGol(id: number): Observable<any> {
        return this.http.delete(`${this.apiUrl}/goles/${id}`);
    }

    registrarTarjeta(partidoId: number, data: { jugador_id: number; equipo_id: number; tipo: string; minuto: number }): Observable<any> {
        return this.http.post(`${this.apiUrl}/partido/${partidoId}/tarjetas`, data);
    }

    eliminarTarjeta(id: number): Observable<any> {
        return this.http.delete(`${this.apiUrl}/tarjetas/${id}`);
    }
}