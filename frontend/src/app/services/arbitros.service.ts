import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Arbitro {
    id: number;
    nombre: string;
    email: string;
    usuario: string;
}

@Injectable({ providedIn: 'root' })
export class ArbitrosService {

    private apiUrl = 'http://localhost:3000/api/arbitros';

    constructor(private http: HttpClient) {}

    listar(): Observable<Arbitro[]> {
        return this.http.get<Arbitro[]>(this.apiUrl);
    }

    misPartidos(): Observable<any[]> {
        return this.http.get<any[]>(`${this.apiUrl}/mis-partidos`);
    }

    detallePartido(id: number): Observable<any> {
        return this.http.get<any>(`${this.apiUrl}/partido/${id}`);
    }
}