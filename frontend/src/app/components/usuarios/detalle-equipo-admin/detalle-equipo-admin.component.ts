import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { UsuariosService, Usuario, EquipoDeAdminResp } from '../../../services/usuarios.service';

@Component({
  selector: 'app-detalle-equipo-admin',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './detalle-equipo-admin.component.html',
  styleUrl: './detalle-equipo-admin.component.css'
})
export class DetalleEquipoAdminComponent implements OnInit {
  admin = signal<{ id: number; nombre: string; email: string; rol: string; estado: string } | null>(null);
  equipo = signal<Usuario[]>([]);
  cargando = signal(true);
  errorMsg = signal('');

  constructor(
    private route: ActivatedRoute,
    private usuariosService: UsuariosService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) { this.errorMsg.set('ID inválido'); this.cargando.set(false); return; }

    this.usuariosService.listarEquipoDeAdmin(id).subscribe({
      next: (resp: EquipoDeAdminResp) => {
        this.admin.set(resp.admin);
        this.equipo.set(resp.equipo);
        this.cargando.set(false);
      },
      error: (err: any) => {
        this.errorMsg.set(err?.error?.msg || 'Error cargando equipo');
        this.cargando.set(false);
      }
    });
  }

  getEstadoClass(estado: string): string {
    return `estado-${estado}`;
  }
}