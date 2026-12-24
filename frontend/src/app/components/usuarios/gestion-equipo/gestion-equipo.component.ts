// gestion-equipo.component.ts
import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UsuariosService, Usuario } from '../../../services/usuarios.service';

@Component({
  selector: 'app-gestion-equipo',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-equipo.component.html',
  styleUrl: './gestion-equipo.component.css'
})
export class GestionEquipoComponent implements OnInit {
  usuarios = signal<Usuario[]>([]);
  cargando = signal(true);
  mensaje = signal('');
  errorMsg = signal('');

  // Formulario de invitación
  mostrarForm = signal(false);
  nuevoNombre = '';
  nuevoUsuario = '';
  nuevoEmail = '';
  nuevoRol: 'ARBITRO' | 'ENCARGADO' = 'ARBITRO';
  creando = signal(false);

  // Código recién generado (para mostrar al ADMIN)
  codigoGenerado = signal<{ 
    nombre: string; 
    email: string; 
    rol: string; 
    codigo: string; 
    usuario: string 
  } | null>(null);

  miRol = sessionStorage.getItem('rol') || '';

  get esAdmin(): boolean {
    return this.miRol === 'ADMIN';
  }

  constructor(private usuariosService: UsuariosService) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.usuariosService.listar().subscribe({
      next: (data) => {
        // Solo muestro ARBITRO y ENCARGADO de mi tenant
        this.usuarios.set(data.filter(u => ['ARBITRO', 'ENCARGADO'].includes(u.rol)));
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false)
    });
  }

  abrirForm(): void {
    this.mostrarForm.set(true);
    this.codigoGenerado.set(null);
    this.errorMsg.set('');
  }

  cerrarForm(): void {
    this.mostrarForm.set(false);
    this.nuevoNombre = '';
    this.nuevoEmail = '';
    this.nuevoUsuario = '';
    this.nuevoRol = 'ARBITRO';
  }

crear(): void {
  if (!this.nuevoNombre.trim() || !this.nuevoEmail.trim()) {
    this.errorMsg.set('Nombre y email son obligatorios');
    return;
  }

  this.creando.set(true);
  this.errorMsg.set('');

  const payload: any = {
    nombre: this.nuevoNombre.trim(),
    email: this.nuevoEmail.trim(),
    rol: this.nuevoRol
  };

  if (this.nuevoUsuario.trim()) {
    payload.usuario = this.nuevoUsuario.trim();
  }

  this.usuariosService.crearUsuarioTenant(payload).subscribe({
    next: (resp) => {
      this.creando.set(false);
      this.cerrarForm();
      this.codigoGenerado.set({
        nombre: resp.usuario.nombre,
        email: resp.usuario.email,
        usuario: resp.usuario.usuario,   // 👈 ahora sí lo mostramos
        rol: resp.usuario.rol,
        codigo: resp.usuario.codigoAcceso
      });
      this.mostrarMensaje(`✅ ${resp.usuario.rol} creado`);
      this.cargar();
    },
    error: (err) => {
      this.creando.set(false);
      this.errorMsg.set(err?.error?.msg || 'Error creando usuario');
    }
  });
}

  desvincular(u: Usuario): void {
    if (!confirm(`¿Desvincular a ${u.nombre}?`)) return;
    this.usuariosService.desvincular(u.id).subscribe({
      next: () => { this.mostrarMensaje('Usuario desvinculado'); this.cargar(); },
      error: (err) => this.errorMsg.set(err?.error?.msg || 'Error')
    });
  }

  private mostrarMensaje(msg: string): void {
    this.mensaje.set(msg);
    setTimeout(() => this.mensaje.set(''), 3000);
  }
}