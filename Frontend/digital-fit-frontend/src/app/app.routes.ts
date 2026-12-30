import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login';
import { RegisterComponent } from './pages/register/register';
import { EntrenamientosComponent } from './pages/entrenamientos/entrenamientos';
import { ValoracionesComponent } from './pages/valoraciones/valoraciones';
import { DetalleEntrenamientoComponent } from './pages/detalle-entrenamientos/detalle-entrenamiento-base/detalle-entrenamiento-base';
import { MisEntrenamientosComponent } from './pages/entrenamientos/mis-entrenamientos/mis-entrenamientos';
import { DetalleMiEntrenamientoComponent } from './pages/detalle-entrenamientos/detalle-mis-entrenamientos/detalle-mis-entrenamientos';
import { EntrenamientosComunidadComponent } from './pages/entrenamientos/comunidad/entrenamientos-comunidad';
import { DetalleEntrenamientoComunidadComponent } from './pages/detalle-entrenamientos/detalle-comunidad/detalle-entrenamiento-comunidad/detalle-entrenamiento-comunidad';
import { HistorialEntrenamientosComponent } from './pages/entrenamientos/historial/historial-entrenamientos';
import { DetalleHistorialEntrenamientoComponent } from './pages/detalle-entrenamientos/detalle-historial/detalle-historial';
import { EstadisticasComponent } from './pages/estadisticas/estadisticas';
import { CrearAdminComponent } from './pages/admin/crear-admin/crear-admin';
import { EntrenarComponent } from './pages/entrenar/entrenar';
import { authGuard } from './guards/auth-guard';
import { publicGuard } from './guards/public-guard';
import { inicioGuard } from './guards/inicio-guard';
import { adminGuard } from './guards/admin-guard';
import { userGuard } from './guards/user-guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  {
    path: 'inicio',
    loadComponent: () => import('./pages/inicio/inicio').then((m) => m.InicioComponent),
    canActivate: [inicioGuard],
  },

  {
    path: 'login',
    component: LoginComponent,
    canActivate: [publicGuard],
    data: { seo: 'login', migas: ['login'] },
  },
  {
    path: 'recuperar',
    loadComponent: () => import('./pages/recuperar/recuperar').then((m) => m.RecuperarComponent),
    canActivate: [publicGuard],
  },

  {
    path: 'register',
    component: RegisterComponent,
    canActivate: [publicGuard],
    data: { seo: 'registro', migas: ['registro'] },
  },

  {
    path: 'dashboard',
    loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.DashboardComponent),
    canActivate: [userGuard],
  },

  {
    path: 'entrenar',
    component: EntrenarComponent,
    canActivate: [userGuard],
    data: { tituloNav: 'entrenar' },
  },
  {
    path: 'chat',
    loadComponent: () => import('./pages/chat/chat').then((m) => m.ChatComponent),
    canActivate: [authGuard],
  },
  {
    path: 'chat/:id',
    loadComponent: () => import('./pages/chat/chat').then((m) => m.ChatComponent),
    canActivate: [authGuard],
  },
  {
    path: 'amigos',
    loadComponent: () => import('./pages/amigos/amigos').then((m) => m.AmigosComponent),
    canActivate: [authGuard],
  },
  {
    path: 'ejercicios',
    loadComponent: () => import('./pages/ejercicios/ejercicios').then((m) => m.EjerciciosComponent),
    canActivate: [userGuard],
  },
  {
    path: 'ejercicios/nuevo',
    loadComponent: () =>
      import('./pages/ejercicios/propio').then((m) => m.EjercicioPropioComponent),
    canActivate: [userGuard],
  },
  {
    path: 'ejercicios/propios/:id',
    loadComponent: () =>
      import('./pages/ejercicios/propio').then((m) => m.EjercicioPropioComponent),
    canActivate: [userGuard],
  },
  {
    path: 'ejercicios/:id',
    loadComponent: () => import('./pages/ejercicios/ficha').then((m) => m.FichaEjercicioComponent),
    canActivate: [userGuard],
  },
  {
    path: 'progreso',
    loadComponent: () => import('./pages/progreso/progreso').then((m) => m.ProgresoComponent),
    canActivate: [userGuard],
  },
  {
    path: 'perfil',
    loadComponent: () => import('./pages/perfil/perfil').then((m) => m.PerfilComponent),
    canActivate: [authGuard],
  },
  {
    path: 'explorar',
    loadComponent: () => import('./pages/explorar/explorar').then((m) => m.ExplorarComponent),
    canActivate: [authGuard],
    data: { tituloNav: 'explorar' },
  },

  {
    path: 'entrenamientos',
    component: EntrenamientosComponent,
    canActivate: [authGuard],
    data: { migas: ['entrenamientos'] },
  },
  {
    path: 'entrenamientos/:id',
    component: DetalleEntrenamientoComponent,
    canActivate: [authGuard],
    data: { migas: ['entrenamientos', 'detalle'] },
  },

  {
    path: 'entrenamientos-comunidad',
    component: EntrenamientosComunidadComponent,
    canActivate: [userGuard],
    data: { migas: ['comunidad'] },
  },
  {
    path: 'entrenamientos-comunidad/:id',
    component: DetalleEntrenamientoComunidadComponent,
    canActivate: [userGuard],
    data: { migas: ['comunidad', 'detalle'] },
  },

  {
    path: 'mis-entrenamientos',
    component: MisEntrenamientosComponent,
    canActivate: [userGuard],
    data: { tituloNav: 'misEntrenamientos', migas: ['misEntrenamientos'] },
  },
  {
    path: 'mis-entrenamientos/:id',
    component: DetalleMiEntrenamientoComponent,
    canActivate: [userGuard],
    data: { migas: ['misEntrenamientos', 'detalle'] },
  },

  {
    path: 'mis-sitios',
    loadComponent: () => import('./pages/mis-sitios/mis-sitios').then((m) => m.MisSitiosComponent),
    canActivate: [userGuard],
    data: { tituloNav: 'misSitios', migas: ['misSitios'] },
  },

  {
    path: 'historial-entrenamientos',
    component: HistorialEntrenamientosComponent,
    canActivate: [userGuard],
    data: { migas: ['historial'] },
  },
  {
    path: 'historial-entrenamientos/:id',
    component: DetalleHistorialEntrenamientoComponent,
    canActivate: [userGuard],
    data: { migas: ['historial', 'detalle'] },
  },

  {
    path: 'estadisticas',
    component: EstadisticasComponent,
    canActivate: [userGuard],
    data: { tituloNav: 'progreso', migas: ['progreso'] },
  },

  {
    path: 'valoraciones',
    component: ValoracionesComponent,
    canActivate: [userGuard],
    data: { tituloNav: 'progreso', migas: ['progreso', 'valoraciones'] },
  },

  {
    path: 'admin/usuarios',
    loadComponent: () => import('./pages/admin/usuarios/usuarios').then((m) => m.UsuariosComponent),
    canActivate: [adminGuard],
    data: { tituloNav: 'usuarios' },
  },
  {
    path: 'admin/crear-admin',
    component: CrearAdminComponent,
    canActivate: [adminGuard],
    data: { tituloNav: 'crearAdmin', migas: ['crearAdmin'] },
  },

  // Direcciones de las pantallas retiradas: llevan a lo que las sustituye.
  { path: 'privados', redirectTo: 'explorar' },
  { path: 'privados/:id', redirectTo: 'explorar' },
  { path: 'publicos', redirectTo: 'explorar' },
  { path: 'publicos/:id', redirectTo: 'explorar' },
  { path: 'mis-centros', redirectTo: 'mis-sitios' },
  { path: 'mis-centros/:id', redirectTo: 'mis-sitios' },
  { path: 'mis-lugares', redirectTo: 'mis-sitios' },
  { path: 'mis-lugares/:id', redirectTo: 'mis-sitios' },

  {
    path: 'privacidad',
    loadComponent: () => import('./pages/privacidad/privacidad').then((m) => m.PrivacidadComponent),
    data: { seo: 'privacidad' },
  },
  {
    path: 'terminos',
    loadComponent: () => import('./pages/terminos/terminos').then((m) => m.TerminosComponent),
    data: { seo: 'terminos' },
  },

  {
    path: '**',
    loadComponent: () =>
      import('./pages/no-encontrado/no-encontrado').then((m) => m.NoEncontradoComponent),
    data: { migas: ['noEncontrado'] },
  },
];
