import { Route, Routes } from '@angular/router';

import { guestGuard } from '../../core/auth/auth.guards';

export const igcseLoginRoute: Route = {
  path: 'igcse/login',
  title: 'IGCSE sign in · Results Analysis',
  canActivate: [guestGuard],
  data: { destination: '/igcse' },
  loadComponent: () => import('../auth/login/login').then((m) => m.Login),
};

export const igcseRoutes: Routes = [
  {
    path: 'overview',
    title: 'IGCSE overview · Results Analysis',
    data: { label: 'Overview' },
    loadComponent: () => import('./overview/overview').then((m) => m.IgcseOverview),
  },
];
