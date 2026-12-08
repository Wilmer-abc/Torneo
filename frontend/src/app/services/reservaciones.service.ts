import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Reservacion {
    id: number;
    nombre: string;
    telefono: string;
    fecha: string;
    hora_inicio: string;
    hora_fin: string;
    costo: number;
    estado: string;
    creadoPor?: number;
    createdAt?: string;
    dia_semana?: string;
}

export interface ResumenDia {
    fecha: string;
    dia: string;
    reservas: number;
    horas: number;
    ingresos: number;
}

export interface ResumenSemana {
    total_reservas: number;
    total_horas: number;
    ingresos_totales: number;
    por_dia: ResumenDia[];
}

export interface Reportes {
    periodo: { desde: string; hasta: string };
    totales: {
        reservas: number;
        horas: number;
        ingresos: number;
        promedio_por_reserva: number;
    };
    por_dia_semana: any[];
    por_hora: any[];
    dia_mas_ocupado: any;
    hora_mas_popular: any;
}

@Injectable({ providedIn: 'root' })
export class ReservacionesService {

    private apiUrl = 'http://localhost:3000/api/reservaciones';

    constructor(private http: HttpClient) {}

    listar(desde: string, hasta: string, estado?: string): Observable<Reservacion[]> {
        let params = new HttpParams().set('desde', desde).set('hasta', hasta);
        if (estado) params = params.set('estado', estado);
        return this.http.get<Reservacion[]>(this.apiUrl, { params });
    }

    resumenSemana(desde: string, hasta: string): Observable<ResumenSemana> {
        const params = new HttpParams().set('desde', desde).set('hasta', hasta);
        return this.http.get<ResumenSemana>(`${this.apiUrl}/resumen`, { params });
    }

    listarPorDia(fecha: string): Observable<any> {
        return this.http.get<any>(`${this.apiUrl}/dia/${fecha}`);
    }

    crear(data: Partial<Reservacion>): Observable<any> {
        return this.http.post<any>(this.apiUrl, data);
    }

    cancelar(id: number): Observable<any> {
        return this.http.patch<any>(`${this.apiUrl}/${id}/cancelar`, {});
    }

    reactivar(id: number): Observable<any> {
        return this.http.patch<any>(`${this.apiUrl}/${id}/reactivar`, {});
    }

    eliminar(id: number): Observable<any> {
        return this.http.delete<any>(`${this.apiUrl}/${id}`);
    }

    reportes(desde: string, hasta: string): Observable<Reportes> {
        const params = new HttpParams().set('desde', desde).set('hasta', hasta);
        return this.http.get<Reportes>(`${this.apiUrl}/reportes`, { params });
    }
}