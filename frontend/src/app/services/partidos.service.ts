import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Partido {
    id?: number;
    torneo_id: number;
    equipo_local: number;
    equipo_visitante: number;
    fecha?: string;
    hora?: string;
    jornada?: number;
    semana?: number;
    fase?: string;
    arbitro_id?: number;
    estado?: string;
    goles_local?: number;
    goles_visitante?: number;
    acta_cerrada?: boolean;
    cancha?: string;
    // Relaciones expandidas
    local?: any;
    visitante?: any;
    arbitro?: any;
}

@Injectable({ providedIn: 'root' })
export class PartidosService {

    private apiUrl = 'http://localhost:3000/api/partidos';

    constructor(private http: HttpClient) {}

    listarPorTorneo(torneoId: number, filtros?: any): Observable<Partido[]> {
        let params: any = {};
        if (filtros?.jornada) params.jornada = filtros.jornada;
        if (filtros?.fase) params.fase = filtros.fase;
        if (filtros?.equipoId) params.equipoId = filtros.equipoId;

        return this.http.get<Partido[]>(`${this.apiUrl}/torneo/${torneoId}`, { params });
    }

    obtener(id: number): Observable<Partido> {
        return this.http.get<Partido>(`${this.apiUrl}/${id}`);
    }

    generarPartidos(torneoId: number, data: any): Observable<any> {
        return this.http.post(`${this.apiUrl}/torneo/${torneoId}/generar`, data);
    }

    crear(data: Partido): Observable<any> {
        return this.http.post(this.apiUrl, data);
    }

    actualizar(id: number, data: Partido): Observable<any> {
        return this.http.put(`${this.apiUrl}/${id}`, data);
    }

    asignarArbitro(id: number, arbitro_id: number | null): Observable<any> {
        return this.http.patch(`${this.apiUrl}/${id}/arbitro`, { arbitro_id });
    }

    eliminar(id: number): Observable<any> {
        return this.http.delete(`${this.apiUrl}/${id}`);
    }

    eliminarTodos(torneoId: number): Observable<any> {
        return this.http.delete(`${this.apiUrl}/torneo/${torneoId}/todos`);
    }
}