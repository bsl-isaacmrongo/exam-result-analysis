import { InjectionToken } from '@angular/core';

import { environment } from '../../../environments/environment';

/** API base prefix before `/api/...` routes, e.g. `http://localhost:8000` or `/analytics`. */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => environment.apiBaseUrl.replace(/\/+$/, ''),
});
