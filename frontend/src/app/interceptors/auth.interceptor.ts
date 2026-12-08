// interceptors/auth.interceptor.ts
import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const router = inject(Router);

    // Buscar token en ambos storages
    const token = sessionStorage.getItem('token') || localStorage.getItem('token');

    // Clonar la petición con el header si hay token
    let authReq = req;
    if (token) {
        authReq = req.clone({
            setHeaders: {
                Authorization: `Bearer ${token}`
            }
        });
    }

    // Manejar errores 401
    return next(authReq).pipe(
        catchError((error: HttpErrorResponse) => {
            if (error.status === 401) {
                console.warn('⚠️ Sesión expirada, redirigiendo al login');
                sessionStorage.clear();
                localStorage.clear();
                router.navigate(['/login']);
            }
            return throwError(() => error);
        })
    );
};