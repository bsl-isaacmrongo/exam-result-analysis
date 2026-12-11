import { Route, Routes } from '@angular/router';

import { authGuard, guestGuard } from './core/auth/auth.guards';
import { curriculumGuard } from './core/curriculum/curriculum.guard';
import { pickSchoolGuard, schoolGuard } from './core/school/school.guard';
import { igcseLoginRoute, igcseRoutes } from './features/igcse/igcse.routes';

const comingSoon = (path: string, label: string) => ({
  path,
  title: `${label} · Results Analysis`,
  data: { label },
  loadComponent: () =>
    import('./features/dashboard/coming-soon/coming-soon').then((m) => m.ComingSoon),
});

const ibRoutes: Routes = [
  {
    path: 'overview',
    title: 'Overview · Results Analysis',
    data: { label: 'Overview' },
    loadComponent: () =>
      import('./features/dashboard/overview/overview').then((m) => m.Overview),
  },
  {
    path: 'subjects',
    title: 'Subjects · Results Analysis',
    data: { label: 'Subjects' },
    loadComponent: () =>
      import('./features/dashboard/subjects/subjects').then((m) => m.Subjects),
  },
  {
    path: 'cohorts',
    title: 'Cohorts · Results Analysis',
    data: { label: 'Cohorts' },
    loadComponent: () =>
      import('./features/dashboard/cohorts/cohorts').then((m) => m.Cohorts),
  },
  {
    path: 'students',
    title: 'Student results · Results Analysis',
    data: { label: 'Student results' },
    loadComponent: () =>
      import('./features/students/student-results').then((m) => m.StudentResults),
  },
  comingSoon('reports', 'Reports'),
  {
    path: 'imports',
    title: 'Data imports · Results Analysis',
    data: { label: 'Data imports' },
    loadComponent: () => import('./features/imports/imports').then((m) => m.Imports),
  },
];

const managementRoutes: Routes = [
  {
    path: 'team-access',
    title: 'Team & Access · Results Analysis',
    data: { label: 'Team & Access' },
    loadComponent: () =>
      import('./features/settings/team-access').then((m) => m.TeamAccess),
  },
  {
    path: 'settings',
    data: { label: 'Settings' },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'schools' },
      {
        path: 'schools',
        title: 'Schools · Results Analysis',
        data: { label: 'Schools' },
        loadComponent: () => import('./features/settings/schools').then((m) => m.Schools),
      },
    ],
  },
];

function curriculumDashboard(slug: string, children: Routes): Route {
  return {
    path: ':curriculum',
    canMatch: [(_route, segments) => segments[0]?.path === slug],
    canActivate: [authGuard, curriculumGuard],
    children: [
      { path: '', pathMatch: 'full', canActivate: [pickSchoolGuard], children: [] },
      {
        path: ':school',
        canActivate: [schoolGuard],
        loadComponent: () =>
          import('./core/layout/dashboard.layout').then((m) => m.DashboardLayout),
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'overview' },
          ...children,
          ...managementRoutes,
        ],
      },
    ],
  };
}

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'curricula' },
  {
    path: '',
    loadComponent: () => import('./core/layout/auth.layout').then((m) => m.AuthLayout),
    children: [
      igcseLoginRoute,
      {
        path: 'login',
        title: 'Sign in · Results Analysis',
        canActivate: [guestGuard],
        loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
      },
    ],
  },
  {
    path: 'curricula',
    title: 'Choose a curriculum · Results Analysis',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/curricula/select-curriculum').then((m) => m.SelectCurriculum),
  },
  {
    ...curriculumDashboard('igcse', igcseRoutes),
    data: { loginPath: '/igcse/login' },
  },
  curriculumDashboard('ib', ibRoutes),
  { path: '**', redirectTo: 'curricula' },
];
