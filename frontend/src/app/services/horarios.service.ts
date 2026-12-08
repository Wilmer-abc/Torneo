import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface HorarioDisponible {
    id?: number;
    torneo_id: number;
    dia_semana: string;
    hora: string;
    cancha?: string;
    activo?: boolean;
}

@Injectable({ providedIn: 'root' })
export class HorariosService {

    private apiUrl = 'http://localhost:3000/api/horarios';

    constructor(private http: HttpClient) {}

    listarPorTorneo(torneoId: number): Observable<HorarioDisponible[]> {
        return this.http.get<HorarioDisponible[]>(`${this.apiUrl}/torneo/${torneoId}`);
    }

    crear(data: HorarioDisponible): Observable<any> {
        return this.http.post(this.apiUrl, data);
    }

    crearLote(torneo_id: number, horarios: HorarioDisponible[]): Observable<any> {
        return this.http.post(`${this.apiUrl}/lote`, { torneo_id, horarios });
    }

    eliminar(id: number): Observable<any> {
        return this.http.delete(`${this.apiUrl}/${id}`);
    }
}