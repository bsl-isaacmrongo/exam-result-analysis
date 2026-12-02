import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { API_BASE_URL } from '../api/api-config';
import { ManagedUser, UserAccessUpdate } from './team-access.models';

@Injectable({ providedIn: 'root' })
export class TeamAccessService {
  private readonly http = inject(HttpClient);
  private readonly api = `${inject(API_BASE_URL)}/api/auth/users`;

  list(): Promise<ManagedUser[]> {
    return firstValueFrom(this.http.get<ManagedUser[]>(this.api));
  }

  update(userId: number, changes: UserAccessUpdate): Promise<ManagedUser> {
    return firstValueFrom(
      this.http.patch<ManagedUser>(`${this.api}/${userId}`, changes),
    );
  }

  unlock(userId: number): Promise<ManagedUser> {
    return firstValueFrom(
      this.http.post<ManagedUser>(`${this.api}/${userId}/unlock`, null),
    );
  }
}

export function teamAccessErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'Something went wrong. Please try again.';
  }
  const detail = (error.error as { detail?: unknown } | null)?.detail;
  if (typeof detail === 'string') return detail;
  if (error.status === 0) return "Can't reach the server. Check your connection.";
  if (error.status === 403) return 'Only administrators can change user access.';
  if (error.status === 404) return 'This user no longer exists. Reload the list.';
  return 'The user could not be updated. Please try again.';
}
