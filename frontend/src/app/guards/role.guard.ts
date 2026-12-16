// guards/role.guard.ts
import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    const rolesPermitidos: string[] = route.data?.['roles'] || [];
    const rolActual = sessionStorage.getItem('rol') || '';

    if (rolesPermitidos.length === 0) return true;

    if (!rolesPermitidos.includes(rolActual)) {
      this.router.navigate(['/login']);
      return false;
    }
    return true;
  }
}