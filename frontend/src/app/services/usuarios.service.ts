// services/usuarios.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Usuario {
    id: number;
    nombre: string;
    usuario?: string;
    email: string;
    rol: string;
    estado: string;
    googleId?: string;
}

@Injectable({ providedIn: 'root' })
export class UsuariosService {

    private apiUrl = 'http://localhost:3000/api/usuarios';

    constructor(private http: HttpClient) {}

    listar(): Observable<Usuario[]> {
        return this.http.get<Usuario[]>(this.apiUrl);
    }

    listarPendientes(): Observable<Usuario[]> {
        return this.http.get<Usuario[]>(`${this.apiUrl}/pendientes`);
    }

    aprobar(id: number, rol: string): Observable<any> {
        return this.http.patch(`${this.apiUrl}/${id}/aprobar`, { rol });
    }

    rechazar(id: number): Observable<any> {
        return this.http.patch(`${this.apiUrl}/${id}/rechazar`, {});
    }

    cambiarRol(id: number, nuevoRol: string): Observable<any> {
        return this.http.patch(`${this.apiUrl}/${id}/cambiar-rol`, { nuevoRol });
    }

    eliminar(id: number): Observable<any> {
        return this.http.delete(`${this.apiUrl}/${id}`);
    }
}