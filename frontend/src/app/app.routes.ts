// app.routes.ts
import { Routes } from '@angular/router';

// Auth / login
import { LoginComponent } from './components/login/login.component';
import { ForgotPasswordComponent } from './components/login/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './components/login/reset-password/reset-password.component';
import { VerificarCodigoComponent } from './components/login/verificar-codigo/verificar-codigo.component';
import { SetPasswordComponent } from './components/login/set-password.component';

// Dashboards
import { AdminComponent } from './components/dashboard/admin/admin.component';
import { ArbitroComponent } from './components/dashboard/arbitro/arbitro.component';
import { SuperAdminComponent } from './components/dashboard/super-admin/super-admin.component';

// Layouts
import { AdminLayoutComponent } from './layouts/admin-layout/admin-layout.component';
import { ArbitroLayoutComponent } from './layouts/arbitro-layout/arbitro-layout.component';

// Usuarios
import { DetalleEquipoAdminComponent } from './components/usuarios/detalle-equipo-admin/detalle-equipo-admin.component';
import { GestionUsuariosComponent } from './components/usuarios/gestion-usuarios/gestion-usuarios.component';

// Reservaciones
import { CalendarioSemanalComponent } from './components/reservaciones/calendario-semanal/calendario-semanal.component';
import { DetalleDiaComponent } from './components/reservaciones/detalle-dia/detalle-dia.component';
import { FormReservacionComponent } from './components/reservaciones/form-reservacion/form-reservacion.component';
import { ReportesComponent } from './components/reservaciones/reportes/reportes.component';

// Torneos
import { ListaTorneosComponent } from './components/torneos/lista-torneos/lista-torneos.component';
import { FormTorneoComponent } from './components/torneos/form-torneo/form-torneo.component';
import { DetalleTorneoComponent } from './components/torneos/detalle-torneo/detalle-torneo.component';
import { TabEquiposComponent } from './components/torneos/tabs/tab-equipos/tab-equipos.component';
import { FormEquipoComponent } from './components/torneos/form-equipo/form-equipo.component'; 
import { TabPosicionesComponent } from './components/torneos/tabs/tab-posiciones/tab-posiciones.component';
import { TabGoleadoresComponent } from './components/torneos/tabs/tab-goleadores/tab-goleadores.component';
import { TabMultasComponent } from './components/torneos/tabs/tab-multas/tab-multas.component';

// Inscripción pública
import { FormInscripcionComponent } from './components/inscripcion-publica/form-inscripcion/form-inscripcion.component';
import { GraciasComponent } from './components/inscripcion-publica/gracias/gracias.component';

// Árbitro
import { MisPartidosComponent } from './components/arbitro/mis-partidos/mis-partidos.component';
import { ActaPartidoComponent } from './components/arbitro/acta-partido/acta-partido.component';

// Guards
import { AuthGuard } from './guard/auth.guard';
import { RoleGuard } from './guards/role.guard';
import { GestionEquipoComponent } from './components/usuarios/gestion-equipo/gestion-equipo.component';

export const routes: Routes = [
  // ============================================
  // PÚBLICAS
  // ============================================
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'verificar-codigo', component: VerificarCodigoComponent },
  { path: 'set-password', component: SetPasswordComponent }, // valida tokenSetPassword internamente

  // ============================================
  // INSCRIPCIÓN PÚBLICA
  // ============================================
  { path: 'inscripcion/gracias', component: GraciasComponent },
  { path: 'inscripcion/:codigo', component: FormInscripcionComponent },

  // ============================================
  // 👑 SUPER_ADMIN
  // ============================================
  {
    path: 'super-admin',
    component: AdminLayoutComponent,
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['SUPER_ADMIN'] },
    children: [
      { path: '', component: SuperAdminComponent },
      { path: 'usuarios', component: GestionUsuariosComponent },
      { path: 'pendientes', component: GestionUsuariosComponent },
      { path: 'usuarios', component: GestionUsuariosComponent },
      { path: 'usuarios/:id/equipo', component: DetalleEquipoAdminComponent },
      { path: 'pendientes', component: GestionUsuariosComponent }
      
    ]
  },

  // ============================================
  // 🎯 ADMIN (dueño/coordinador de torneo)
  // ============================================
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMIN'] }, // 👈 SUPER_ADMIN ya tiene su panel; si quieres que entre, agrégalo aquí
    children: [
      { path: '', component: AdminComponent },
      { path: 'equipo', component: GestionEquipoComponent },

      // Usuarios (invitar árbitros)
      { path: 'usuarios', component: GestionUsuariosComponent },

      // Reservaciones
      { path: 'reservaciones', component: CalendarioSemanalComponent },
      { path: 'reservaciones/nueva', component: FormReservacionComponent },
      { path: 'reservaciones/dia/:fecha', component: DetalleDiaComponent },
      { path: 'reservaciones/reportes', component: ReportesComponent },

      // Torneos
      { path: 'torneos', component: ListaTorneosComponent },
      { path: 'torneos/nuevo', component: FormTorneoComponent },
      { path: 'torneos/:id/editar', component: FormTorneoComponent },
      { path: 'torneos/:id', component: DetalleTorneoComponent },
      { path: 'torneos/:id/equipos', component: TabEquiposComponent },
      { path: 'torneos/:id/equipos/nuevo', component: FormEquipoComponent },
      { path: 'torneos/:torneoId/equipos/:equipoId/editar', component: FormEquipoComponent },
      { path: 'torneos/:id/posiciones', component: TabPosicionesComponent },
      { path: 'torneos/:id/goleadores', component: TabGoleadoresComponent },
      { path: 'torneos/:id/multas', component: TabMultasComponent },


      
    ]
  },

  // ============================================
  // 👨‍⚖️ ÁRBITRO (solo su panel)
  // ============================================
  {
    path: 'arbitro',
    component: ArbitroLayoutComponent, // 👈 antes faltaba esto
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ARBITRO'] }, // 👈 solo árbitro
    children: [
      { path: '', component: MisPartidosComponent },
      { path: 'partido/:id', component: ActaPartidoComponent }
    ]
  },

  // Fallback
  { path: '**', redirectTo: 'login' }
];