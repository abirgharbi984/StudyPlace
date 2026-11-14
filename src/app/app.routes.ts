import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';
import { AdminGuard } from './guards/admin.guard';
import { HistoriqueComponent } from './features/admin/historique/historique.component';

export const routes: Routes = [

  // ── Routes publiques (avec navbar principale) ──
  {
    path: '',
    loadComponent: () =>
      import('./components/mainNavbar/navbar.component').then(m => m.NavbarComponent),
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      {
        path: 'home',
        loadComponent: () =>
          import('./features/home/home.component').then(m => m.HomeComponent)
      },
      {
        path: 'howWorks',
        loadComponent: () =>
          import('./features/howWorks/howWorks.component').then(m => m.HowWorksComponent)
      },
      {
        path: 'login',
        loadComponent: () =>
          import('./features/auth/login/login.component').then(m => m.LoginComponent)
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./features/auth/register/register.component').then(m => m.RegisterComponent)
      },
      {
        path: 'contact',
        loadComponent: () =>
          import('./features/contact/contact.component').then(m => m.ContactComponent)
      }
    ]
  },

  // ── Routes client (avec navbar client) ──
  {
    path: 'client',
    loadComponent: () =>
      import('./components/clientNavbar/navbar.component').then(m => m.NavbarComponent),
    canActivate: [AuthGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/client/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'reservation',
        loadComponent: () =>
          import('./features/client/reservation/reservation.component').then(m => m.ReservationComponent)
      },
      {
        path: 'focus',
        loadComponent: () =>
          import('./features/client/focus/focus.component').then(m => m.FocusComponent)
      }
    ]
  },

  // ── Routes admin (avec navbar admin) ──
  {
    path: 'admin',
    loadComponent: () =>
      import('./components/adminNavbar/navbar.component').then(m => m.NavbarComponent),
    canActivate: [AdminGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/admin/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'utilisateurs',
        loadComponent: () =>
          import('./features/admin/utilisateur/utilisateur.component').then(m => m.UtilisateursComponent)
      },
      {
        path: 'reservations',
        loadComponent: () =>
          import('./features/admin/reservation/reservation.component').then(m => m.ReservationsComponent)
      },
      {
        path: 'places',
        loadComponent: () =>
          import('./features/admin/places/places.component').then(m => m.PlacesComponent)
      },
      { path: 'historique', component: HistoriqueComponent }
    ]
  },
  {
    path: '**',
    redirectTo: 'home'
  }
];