import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from './auth.service';

/** Routes that require a signed-in user. */
export const authGuard: CanActivateFn = async (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = await auth.ensureSession().catch(() => null);
  const loginPath = (route.data['loginPath'] as string | undefined) ?? '/login';
  return user ? true : router.createUrlTree([loginPath], { queryParams: { returnUrl: state.url } });
};

/** The login page: bounce already-signed-in users to the app. */
export const guestGuard: CanActivateFn = async (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = await auth.ensureSession().catch(() => null);
  return user ? router.createUrlTree([(route.data['destination'] as string | undefined) ?? '/']) : true;
};
