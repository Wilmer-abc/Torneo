// guards/role.guard.ts
import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {

    constructor(private router: Router) {}

    canActivate(route: ActivatedRouteSnapshot): boolean {
        const rolesPermitidos = route.data['roles'] as string[];
        const rolActual = sessionStorage.getItem('rol');

        if (!rolActual) {
            this.router.navigate(['/login']);
            return false;
        }

        if (!rolesPermitidos || rolesPermitidos.includes(rolActual)) {
            return true;
        }

        // Redirigir a donde sí tenga acceso
        if (rolActual === 'SUPER_ADMIN') {
            this.router.navigate(['/super-admin']);
        } else if (rolActual === 'ADMIN') {
            this.router.navigate(['/admin']);
        } else {
            this.router.navigate(['/arbitro']);
        }
        return false;
    }
}
