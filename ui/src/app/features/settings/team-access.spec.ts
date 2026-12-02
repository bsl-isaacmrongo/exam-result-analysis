import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AuthService } from '../../core/auth/auth.service';
import { ManagedUser } from '../../core/auth/team-access.models';
import { TeamAccessService } from '../../core/auth/team-access.service';
import { TeamAccess } from './team-access';

const USER: ManagedUser = {
  id: 1,
  name: 'Jane Doe',
  email: 'jane@example.org',
  role: 'user',
  is_active: true,
  failed_login_attempts: 2,
  locked_until: new Date(Date.now() + 60_000).toISOString(),
  last_login_at: '2026-11-30T10:00:00Z',
};

describe('TeamAccess', () => {
  let currentUser: WritableSignal<{ id: number; role: string }>;
  let list: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    currentUser = signal({ id: 9, role: 'user' });
    list = vi.fn().mockResolvedValue([USER]);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'team-access', component: TeamAccess }]),
        { provide: AuthService, useValue: { user: currentUser } },
        { provide: TeamAccessService, useValue: { list } },
      ],
    });
  });

  async function render(role: 'admin' | 'user') {
    currentUser.set({ id: 9, role });
    const harness = await RouterTestingHarness.create('/team-access');
    await harness.fixture.whenStable();
    return harness;
  }

  it('shows users without an action column to staff', async () => {
    const harness = await render('user');
    const el = harness.routeNativeElement!;

    expect(list).toHaveBeenCalledOnce();
    expect(el.textContent).toContain('jane@example.org');
    const lastLogin = el
      .querySelector('tbody tr td:nth-of-type(3)')
      ?.textContent?.trim()
      .replace(/\s+/g, ' ');
    expect(lastLogin).toMatch(/^\w{3} \d{1,2}, \d{4}, \d{1,2}:\d{2}:\d{2} [AP]M$/);
    expect(lastLogin).not.toMatch(/\.\d{3}/);
    expect([...el.querySelectorAll('thead th')].map((th) => th.textContent?.trim())).toEqual([
      'Name',
      'Email',
      'Role',
      'Last login',
    ]);
    expect(el.querySelector('button')?.textContent).toContain('Refresh');
  });

  it('keeps the action column hidden for admins for now', async () => {
    const harness = await render('admin');
    const el = harness.routeNativeElement!;

    expect([...el.querySelectorAll('thead th')].map((th) => th.textContent?.trim())).toEqual([
      'Name',
      'Email',
      'Role',
      'Last login',
    ]);
    expect(el.querySelector('#role-1')).toBeNull();
    expect(el.textContent).not.toContain('Disable');
    expect(el.textContent).not.toContain('Unlock');
  });
});
