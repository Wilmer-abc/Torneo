// gestion-usuarios.component.ts
import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { UsuariosService, Usuario } from '../../../services/usuarios.service';

@Component({
    selector: 'app-gestion-usuarios',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './gestion-usuarios.component.html',
    styleUrl: './gestion-usuarios.component.css'
})
export class GestionUsuariosComponent implements OnInit {

    usuarios = signal<Usuario[]>([]);
    filtro = signal<'todos' | 'pendiente' | 'activo'>('todos');
    cargando = signal(true);
    mensaje = signal('');
    errorMsg = signal('');

    miRol = sessionStorage.getItem('rol') || '';

    get esSuperAdmin(): boolean {
        const rol = sessionStorage.getItem('rol') || '';
        return rol === 'SUPER_ADMIN';
    }

    // GETTER para saber si puede editar
    get puedeEditar(): boolean {
        return this.esSuperAdmin;
    }

    // Contadores reactivos
    totalPendientes = computed(() =>
        this.usuarios().filter(u => u.estado === 'pendiente').length
    );

    totalActivos = computed(() =>
        this.usuarios().filter(u => u.estado === 'activo').length
    );

    // Lista filtrada reactiva
    usuariosFiltrados = computed(() => {
        const f = this.filtro();
        if (f === 'todos') return this.usuarios();
        return this.usuarios().filter(u => u.estado === f);
    });

    constructor(
    private usuariosService: UsuariosService,
    private router: Router
    ) {}

    verEquipo(u: Usuario): void {
    if (u.rol !== 'ADMIN') return;
    this.router.navigate(['/super-admin/usuarios', u.id, 'equipo']);
    }

    ngOnInit(): void {
        this.cargar();
    }

    cargar(): void {
        this.cargando.set(true);
        this.usuariosService.listar().subscribe({
            next: (data) => {
                this.usuarios.set(data);
                this.cargando.set(false);
            },
            error: () => this.cargando.set(false)
        });
    }

    cambiarFiltro(f: 'todos' | 'pendiente' | 'activo'): void {
        this.filtro.set(f);
    }

    aprobar(u: Usuario, rol: string): void {
        if (!confirm(`¿Aprobar a ${u.nombre} como ${rol}?`)) return;

        this.usuariosService.aprobar(u.id, rol).subscribe({
            next: () => {
                this.mostrarMensaje(`✅ ${u.nombre} aprobado como ${rol}`);
                this.cargar();
            },
            error: (err) => this.mostrarError(err?.error?.msg || 'Error al aprobar')
        });
    }

    rechazar(u: Usuario): void {
        if (!confirm(`¿Rechazar a ${u.nombre}?`)) return;

        this.usuariosService.rechazar(u.id).subscribe({
            next: () => {
                this.mostrarMensaje('Usuario rechazado');
                this.cargar();
            },
            error: (err) => this.mostrarError(err?.error?.msg || 'Error al rechazar')
        });
    }

    cambiarRol(u: Usuario): void {
        const nuevoRol = prompt('Nuevo rol (SUPER_ADMIN, ADMIN, ARBITRO):', u.rol);
        if (!nuevoRol) return;

        this.usuariosService.cambiarRol(u.id, nuevoRol).subscribe({
            next: () => {
                this.mostrarMensaje(`Rol cambiado a ${nuevoRol}`);
                this.cargar();
            },
            error: (err) => this.mostrarError(err?.error?.msg || 'Error al cambiar rol')
        });
    }

    eliminar(u: Usuario): void {
        if (!confirm(`⚠️ ¿ELIMINAR definitivamente a ${u.nombre}?`)) return;

        this.usuariosService.eliminar(u.id).subscribe({
            next: () => {
                this.mostrarMensaje('Usuario eliminado');
                this.cargar();
            },
            error: (err) => this.mostrarError(err?.error?.msg || 'Error al eliminar')
        });
    }

    private mostrarMensaje(msg: string): void {
        this.mensaje.set(msg);
        setTimeout(() => this.mensaje.set(''), 3000);
    }

    private mostrarError(msg: string): void {
        this.errorMsg.set(msg);
        setTimeout(() => this.errorMsg.set(''), 4000);
    }

    // gestion-usuarios.component.ts (agrega método)
        invitarArbitro(): void {
        const email = prompt('Email del árbitro:');
        if (!email) return;
        const nombre = prompt('Nombre del árbitro:');
        if (!nombre) return;

        this.usuariosService.crearUsuarioTenant({ nombre, email, rol: 'ARBITRO' }).subscribe({
            next: (resp: any) => {
            alert(`Árbitro creado. Código de acceso: ${resp.usuario.codigoAcceso}\n\nCompártelo con ${resp.usuario.email}`);
            this.cargar();
            },
            error: (err: any) => this.mostrarError(err?.error?.msg || 'Error creando árbitro')
        });
        }
}