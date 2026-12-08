import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private apiUrl = 'http://localhost:3000/api/auth'; 

  constructor(private http: HttpClient) {}

  login(creds: { usuario: string; password: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, creds);
  }

   // 👇 NUEVO: Registro público de dueño de torneo
  registroPublico(data: {
    nombre: string;
    email: string;
    usuario: string;
    password: string;
  }): Observable<any> {
    return this.http.post(`${this.apiUrl}/registro-publico`, data);
  }

  // 🔑 Solicitar recuperación (envía email con token)
  forgotPassword(email: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/forgot-password`, { email });
  }

  // 🔑 Restablecer contraseña con token
  resetPassword(token: string, newPassword: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/reset-password`, { token, newPassword });
  }

  loginWithGoogle(idToken: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/google`, { idToken });
  }
}