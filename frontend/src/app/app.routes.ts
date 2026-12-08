import { Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { ForgotPasswordComponent } from './components/login/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './components/login/reset-password/reset-password.component';
import { VerificarCodigoComponent } from './components/login/verificar-codigo/verificar-codigo.component';
import { AdminComponent } from './components/dashboard/admin/admin.component';
import { ArbitroComponent } from './components/dashboard/arbitro/arbitro.component';
import { ArbitroLayoutComponent } from './layouts/arbitro-layout/arbitro-layout.component';
import { SuperAdminComponent } from './components/dashboard/super-admin/super-admin.component';
import { AdminLayoutComponent } from './layouts/admin-layout/admin-layout.component';
import { GestionUsuariosComponent } from './components/usuarios/gestion-usuarios/gestion-usuarios.component';
import { CalendarioSemanalComponent } from './components/reservaciones/calendario-semanal/calendario-semanal.component';
import { DetalleDiaComponent } from './components/reservaciones/detalle-dia/detalle-dia.component';
import { FormReservacionComponent } from './components/reservaciones/form-reservacion/form-reservacion.component';
import { ReportesComponent } from './components/reservaciones/reportes/reportes.component';
import { ListaTorneosComponent } from './components/torneos/lista-torneos/lista-torneos.component';
import { FormTorneoComponent } from './components/torneos/form-torneo/form-torneo.component';
import { DetalleTorneoComponent } from './components/torneos/detalle-torneo/detalle-torneo.component';
import { TabEquiposComponent } from './components/torneos/tabs/tab-equipos/tab-equipos.component';
import { FormInscripcionComponent } from './components/inscripcion-publica/form-inscripcion/form-inscripcion.component';
import { GraciasComponent } from './components/inscripcion-publica/gracias/gracias.component';
import { MisPartidosComponent } from './components/arbitro/mis-partidos/mis-partidos.component';
import { ActaPartidoComponent } from './components/arbitro/acta-partido/acta-partido.component';
import { AuthGuard } from './guard/auth.guard';
import { RoleGuard } from './guards/role.guard';


export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'verificar-codigo', component: VerificarCodigoComponent },

  // ============================================
  // 🌐 RUTAS PÚBLICAS (SIN GUARDS) - INSCRIPCIÓN
  // ============================================
  // ⚠️ El código puede contener letras y guiones, usamos :codigo
  { 
    path: 'inscripcion/gracias', 
    component: GraciasComponent 
  },
  { 
    path: 'inscripcion/:codigo',  // 👈 CAMBIO: acepta cualquier string como código
    component: FormInscripcionComponent 
  },

  // 👑 SUPER_ADMIN
  {
    path: 'super-admin',
    component: AdminLayoutComponent,
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['SUPER_ADMIN'] },
    children: [
      { path: '', component: SuperAdminComponent },
      { path: 'usuarios', component: GestionUsuariosComponent },
      { path: 'pendientes', component: GestionUsuariosComponent }
    ]
  },

  // 🎯 ADMIN (coordinador)
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMIN', 'SUPER_ADMIN'] },
    children: [
      { path: '', component: AdminComponent },
      { path: 'reservaciones', component: CalendarioSemanalComponent },
      { path: 'reservaciones/nueva', component: FormReservacionComponent },
      { path: 'reservaciones/dia/:fecha', component: DetalleDiaComponent },
      { path: 'reservaciones/reportes', component: ReportesComponent },
      { path: 'torneos', component: ListaTorneosComponent },
      { path: 'torneos/nuevo', component: FormTorneoComponent },
      { path: 'torneos/:id/editar', component: FormTorneoComponent },
      { path: 'torneos/:id', component: DetalleTorneoComponent }
    ]
  },

  // 👨‍⚖️ ÁRBITRO
  {
    path: 'arbitro',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ARBITRO', 'ADMIN', 'SUPER_ADMIN'] },
    children: [
        { path: '', component: MisPartidosComponent },
        { path: 'partido/:id', component: ActaPartidoComponent }
    ]
  },

  { path: '**', redirectTo: 'login' }
];