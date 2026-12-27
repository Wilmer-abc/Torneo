// equipos.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Jugador {
    id?: number;
    equipo_id?: number;
    nombre: string;
    dorsal?: number;
    posicion?: string;
    es_capitan?: boolean;
    activo?: boolean;
}

export interface Equipo {
    id?: number;
    torneo_id: number;
    nombre: string;
    delegado?: string;
    telefono?: string;
    email?: string;
    capitan?: string;
    color_principal?: string;
    color_secundario?: string;
    logo?: string;
    estado?: string;
    estado_inscripcion?: string;
    observaciones?: string;
    total_jugadores?: number;
    jugadores?: Jugador[];
}

@Injectable({ providedIn: 'root' })
export class EquiposService {

    private apiUrl = 'http://localhost:3000/api/equipos';

    constructor(private http: HttpClient) {}

    listarPorTorneo(torneoId: number): Observable<Equipo[]> {
        return this.http.get<Equipo[]>(`${this.apiUrl}/torneo/${torneoId}`);
    }

    obtener(id: number): Observable<Equipo> {
    return this.http.get<Equipo>(`${this.apiUrl}/${id}`);
    }

    crear(data: any): Observable<any> {
    return this.http.post(this.apiUrl, data);
    }

    actualizar(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, data);
    }

    cambiarEstado(id: number, estado_inscripcion: string, observaciones?: string): Observable<any> {
        return this.http.patch(`${this.apiUrl}/${id}/estado`, {
            estado_inscripcion,
            observaciones
        });
    }

    eliminar(id: number): Observable<any> {
        return this.http.delete(`${this.apiUrl}/${id}`);
    }

    // Jugadores
    listarJugadores(equipoId: number): Observable<Jugador[]> {
        return this.http.get<Jugador[]>(`${this.apiUrl}/${equipoId}/jugadores`);
    }

    crearJugador(equipoId: number, jugador: Jugador): Observable<any> {
        return this.http.post(`${this.apiUrl}/${equipoId}/jugadores`, jugador);
    }

    actualizarJugador(id: number, jugador: Jugador): Observable<any> {
        return this.http.put(`${this.apiUrl}/jugadores/${id}`, jugador);
    }

    eliminarJugador(id: number): Observable<any> {
        return this.http.delete(`${this.apiUrl}/jugadores/${id}`);
    }
}