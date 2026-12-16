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
  adminId?: number;
}

export interface EquipoDeAdminResp {
  admin: { id: number; nombre: string; email: string; rol: string; estado: string };
  equipo: Usuario[];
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

  // ✅ Crear árbitro/encargado en el tenant → POST /api/usuarios/tenant
  crearUsuarioTenant(payload: { nombre: string; email: string; rol: 'ARBITRO' | 'ENCARGADO' }) {
    return this.http.post<any>(`${this.apiUrl}/tenant`, payload);
  }

  // ✅ Desvincular → PATCH /api/usuarios/:id/desvincular
  desvincular(id: number) {
    return this.http.patch<any>(`${this.apiUrl}/${id}/desvincular`, {});
  }

  listarEquipoDeAdmin(adminId: number): Observable<EquipoDeAdminResp> {
    return this.http.get<EquipoDeAdminResp>(`${this.apiUrl}/${adminId}/equipo`);
 }

}