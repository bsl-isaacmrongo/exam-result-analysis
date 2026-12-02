import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { AuthService } from '../../core/auth/auth.service';
import { ManagedRole, ManagedUser } from '../../core/auth/team-access.models';
import { TeamAccessService, teamAccessErrorMessage } from '../../core/auth/team-access.service';
import { Icon } from '../../shared/ui/icon';

@Component({
  selector: 'app-team-access',
  imports: [DatePipe, Icon],
  templateUrl: './team-access.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamAccess {
  private readonly auth = inject(AuthService);
  private readonly teamAccess = inject(TeamAccessService);

  protected readonly isAdmin = computed(() => this.auth.user()?.role === 'admin');
  protected readonly users = signal<ManagedUser[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly actionError = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly busyUserId = signal<number | null>(null);

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(false);
    try {
      this.users.set(await this.teamAccess.list());
    } catch {
      this.loadError.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  protected async changeRole(user: ManagedUser, event: Event): Promise<void> {
    const role = (event.currentTarget as HTMLSelectElement).value as ManagedRole;
    if (role === user.role) return;
    await this.perform(
      user,
      () => this.teamAccess.update(user.id, { role }),
      `${user.name ?? user.email}'s role was updated.`,
    );
  }

  protected async toggleActive(user: ManagedUser): Promise<void> {
    const isActive = !user.is_active;
    await this.perform(
      user,
      () => this.teamAccess.update(user.id, { is_active: isActive }),
      `${user.name ?? user.email} was ${isActive ? 'enabled' : 'disabled'}.`,
    );
  }

  protected async unlock(user: ManagedUser): Promise<void> {
    await this.perform(
      user,
      () => this.teamAccess.unlock(user.id),
      `${user.name ?? user.email}'s sign-in lock was cleared.`,
    );
  }

  protected needsUnlock(user: ManagedUser): boolean {
    return user.locked_until !== null || user.failed_login_attempts > 0;
  }

  protected isLocked(user: ManagedUser): boolean {
    return user.locked_until !== null && Date.parse(user.locked_until) > Date.now();
  }

  private async perform(
    user: ManagedUser,
    action: () => Promise<ManagedUser>,
    successMessage: string,
  ): Promise<void> {
    this.busyUserId.set(user.id);
    this.actionError.set(null);
    this.notice.set(null);
    try {
      const updated = await action();
      this.users.update((users) => users.map((entry) => (entry.id === updated.id ? updated : entry)));
      this.notice.set(successMessage);
    } catch (error) {
      this.actionError.set(teamAccessErrorMessage(error));
    } finally {
      this.busyUserId.set(null);
    }
  }
}
