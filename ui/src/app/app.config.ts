import { provideHttpClient, withInterceptors, withNoXsrfProtection } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { ApplicationConfig, inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  Router,
  UrlTree,
  provideRouter,
  withRouterConfig,
  withViewTransitions,
} from '@angular/router';
import { provideEchartsCore } from 'ngx-echarts';

import { routes } from './app.routes';
import { apiInterceptor } from './core/api/api.interceptor';
import { authInterceptor } from './core/auth/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // 'always': child routes and guards see :curriculum and :school directly.
    provideRouter(
      routes,
      withRouterConfig({ paramsInheritanceStrategy: 'always' }),
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: ({ transition }) => {
          const window = inject(DOCUMENT).defaultView;
          const router = inject(Router);
          const current = router.lastSuccessfulNavigation()?.finalUrl;
          const next = router.currentNavigation()?.finalUrl;
          const samePath =
            current &&
            next &&
            router.serializeUrl(new UrlTree(current.root)) ===
              router.serializeUrl(new UrlTree(next.root));

          if (samePath || window?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            transition.skipTransition();
          }
        },
      }),
    ),
    provideHttpClient(
      // The API is on another origin (API_BASE_URL); apiInterceptor handles
      // credentials and the CSRF header for it instead of Angular's built-in.
      withNoXsrfProtection(),
      withInterceptors([apiInterceptor, authInterceptor]),
    ),
    // ECharts is loaded on first use, keeping it out of the initial bundle.
    provideEchartsCore({ echarts: () => import('./shared/charts/echarts').then((m) => m.default) }),
  ],
};
