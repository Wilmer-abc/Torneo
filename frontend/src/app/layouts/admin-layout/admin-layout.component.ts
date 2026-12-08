import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent, MenuItem } from '../../components/sidebar/sidebar.component';

@Component({
    selector: 'app-admin-layout',
    standalone: true,
    imports: [CommonModule, RouterOutlet, SidebarComponent],
    templateUrl: './admin-layout.component.html',
    styleUrl: './admin-layout.component.css'
})
export class AdminLayoutComponent {

    menuItems: MenuItem[] = [];
    userName = '';
    userRole = '';

    constructor() {
        const user = JSON.parse(sessionStorage.getItem('usuario') || '{}');
        this.userName = user.nombre || 'Usuario';
        this.userRole = user.rol || '';

        if (user.rol === 'SUPER_ADMIN') {
            this.menuItems = [
                { label: 'Panel', icon: '📊', ruta: '/super-admin' },
                { label: 'Usuarios', icon: '👥', ruta: '/super-admin/usuarios' },
                { label: 'Pendientes', icon: '⏳', ruta: '/super-admin/pendientes' },
                { label: 'Torneos', icon: '🏆', ruta: '/super-admin/torneos' },
                { label: 'Reportes', icon: '📈', ruta: '/super-admin/reportes' }
            ];
        } else if (user.rol === 'ADMIN') {
            this.menuItems = [
                { label: 'Panel', icon: '📊', ruta: '/admin' },
                { label: 'Reservaciones', icon: '🏆', ruta: '/admin/reservaciones' },
                { label: 'Torneos', icon: '🏆', ruta: '/admin/torneos' },
                // { label: 'Equipos', icon: '🏆', ruta: '/admin/equipos' },
                // { label: 'Tabla-posiciones', icon: '🏆', ruta: '/admin/abla-posiciones' },
                // { label: 'Goleadores', icon: '🏆', ruta: '/admin/goleadores' },
                // { label: 'Eliminatorias', icon: '🏆', ruta: '/admin/eliminatorias' },
                // { label: 'Pago-equipos', icon: '🏆', ruta: '/admin/pago-equipos' },
                // { label: 'Multas', icon: '🏆', ruta: '/admin/multas' },
                // { label: 'Árbitros', icon: '👨‍⚖️', ruta: '/admin/arbitros' },
                // { label: 'Partidos', icon: '⚽', ruta: '/admin/partidos' },
                { label: 'Reportes', icon: '📈', ruta: '/admin/reservaciones/reportes' }
            ];
        }
    }
}