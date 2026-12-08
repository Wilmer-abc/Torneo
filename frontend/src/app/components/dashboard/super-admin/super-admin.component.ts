import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UsuariosService, Usuario } from '../../../services/usuarios.service';

@Component({
    selector: 'app-super-admin',
    standalone: true,
    imports: [CommonModule, RouterLink],
    templateUrl: './super-admin.component.html',
    styleUrl: './super-admin.component.css'
})
export class SuperAdminComponent implements OnInit {

    usuarios = signal<Usuario[]>([]);
    pendientes = signal<Usuario[]>([]);
    cargando = signal(true);

    totalAdmins = signal(0);
    totalArbitros = signal(0);
    totalPendientes = signal(0);

    userName = '';

    constructor(private usuariosService: UsuariosService) {
        const user = JSON.parse(sessionStorage.getItem('usuario') || '{}');
        this.userName = user.nombre || 'Usuario';
    }

    ngOnInit(): void {
        this.cargarDatos();
    }

    cargarDatos(): void {
        this.cargando.set(true);

        this.usuariosService.listar().subscribe({
            next: (data) => {
                this.usuarios.set(data);
                this.totalAdmins.set(data.filter(u => u.rol === 'ADMIN' || u.rol === 'SUPER_ADMIN').length);
                this.totalArbitros.set(data.filter(u => u.rol === 'ARBITRO').length);
                this.cargando.set(false);
            },
            error: (err) => {
                console.error('❌ Error cargando usuarios:', err);
                this.cargando.set(false);
            }
        });

        this.usuariosService.listarPendientes().subscribe({
            next: (data) => {
                this.pendientes.set(data);
                this.totalPendientes.set(data.length);
            },
            error: (err) => {
                console.error('❌ Error cargando pendientes:', err);
            }
        });
    }
}