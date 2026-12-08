import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class InscripcionesService {

    private apiUrl = 'http://localhost:3000/api/inscripciones';

    constructor(private http: HttpClient) {}

    generarCodigo(torneoId: number): Observable<any> {
        return this.http.post(`${this.apiUrl}/torneo/${torneoId}/generar`, {});
    }

    obtenerInscripcion(codigo: string): Observable<any> {
        return this.http.get(`${this.apiUrl}/${codigo}`);
    }

    registrarEquipo(codigo: string, data: any): Observable<any> {
        return this.http.post(`${this.apiUrl}/${codigo}/registrar`, data);
    }
}