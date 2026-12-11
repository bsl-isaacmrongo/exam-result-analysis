import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from './app.routes';
import { AuthService } from './core/auth/auth.service';
import { ResultsService } from './core/results/results.service';
import { SchoolService } from './core/school/school.service';

const SCHOOL = { code: 'bge', name: 'Braeburn Garden Estate', curricula: ['ib', 'igcse'], is_active: true };
const BGR = { code: 'bgr', name: 'Braeburn School', curricula: ['ib'], is_active: true };

describe('School settings navigation', () => {
  // Lazy chunks are slow to transform on first import; load them outside the per-test timeout.
  beforeAll(async () => {
    await Promise.all([
      import('./core/layout/dashboard.layout'),
      import('./features/settings/schools'),
      import('./features/dashboard/overview/overview'),
      import('./features/igcse/overview/overview'),
    ]);
  }, 60_000);

  beforeEach(() => {
    const user = { id: 1, email: 'admin@example.com', name: null, role: 'admin' };
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        {
          provide: AuthService,
          useValue: { user: signal(user), ensureSession: vi.fn().mockResolvedValue(user) },
        },
        {
          provide: SchoolService,
          useValue: {
            cached: vi.fn().mockReturnValue([SCHOOL, BGR]),
            forCurriculum: vi.fn().mockResolvedValue([SCHOOL, BGR]),
            listAll: vi.fn().mockResolvedValue([SCHOOL]),
          },
        },
        {
          provide: ResultsService,
          useValue: {
            analysis: vi.fn().mockResolvedValue({
              school: 'bge',
              sessions: [],
              session: null,
              sources: { cem: [], ib_results: [] },
              analysis: null,
            }),
          },
        },
      ],
    });
  });

  it.each(['bge', 'all'])('redirects existing Settings links for %s to Schools', async (school) => {
    const harness = await RouterTestingHarness.create(`/ib/${school}/settings`);
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe(`/ib/${school}/settings/schools`);
    const el = harness.routeNativeElement!;
    expect(el.querySelector('h1')?.textContent).toBe('Schools');
    expect(el.querySelector('tbody')?.textContent).toContain(SCHOOL.name);
    expect(el.querySelector('nav[aria-label="Breadcrumb"] [aria-current="page"]')?.textContent)
      .toContain('Schools');
    const link = el.querySelector<HTMLAnchorElement>('a[href$="/settings/schools"]')!;
    expect(link.getAttribute('aria-current')).toBe('page');
    const toggle = el.querySelector<HTMLButtonElement>('button[aria-controls="submenu-settings"]')!;
    expect(toggle.textContent).toContain('Settings');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(link.closest('ul')?.hidden).toBe(false);
  });

  it.each(['bge', 'all'])('opens the IGCSE overview for %s', async (school) => {
    const harness = await RouterTestingHarness.create(`/igcse/${school}/overview`);

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent)
      .toBe('IGCSE results overview');
    expect(harness.routeNativeElement?.querySelector('a[href$="/subjects"]')).toBeNull();
    expect(TestBed.inject(SchoolService).forCurriculum).toHaveBeenCalledWith('igcse');
    expect(TestBed.inject(ResultsService).analysis).not.toHaveBeenCalled();
  });

  it('redirects an IGCSE dashboard link to the IGCSE sign-in page for guests', async () => {
    TestBed.overrideProvider(AuthService, {
      useValue: {
        ensureSession: vi.fn().mockResolvedValue(null),
        googleLoginUrl: vi.fn().mockReturnValue('/api/auth/google'),
      },
    });

    const harness = await RouterTestingHarness.create('/igcse/bge/overview');
    const router = TestBed.inject(Router);
    const url = router.parseUrl(router.url);

    expect(url.root.children['primary'].segments.map((segment) => segment.path))
      .toEqual(['igcse', 'login']);
    expect(url.queryParams['returnUrl']).toBe('/igcse/bge/overview');
    expect(harness.routeNativeElement?.querySelector('[aria-label="Curricula"]')?.textContent)
      .toContain('BTEC');
  });

  it('toggles the Settings sub-menu', async () => {
    const harness = await RouterTestingHarness.create('/ib/bge/overview');
    await harness.fixture.whenStable();
    const el = harness.routeNativeElement!;
    const toggle = el.querySelector<HTMLButtonElement>('button[aria-controls="submenu-settings"]')!;
    const submenu = el.querySelector<HTMLUListElement>('#submenu-settings')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(submenu.hidden).toBe(true);

    toggle.click();
    await harness.fixture.whenStable();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(submenu.hidden).toBe(false);
    expect(TestBed.inject(Router).url).toBe('/ib/bge/overview');

    toggle.click();
    await harness.fixture.whenStable();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(submenu.hidden).toBe(true);
  });

  it('updates the dashboard colour and logo when switching schools or viewing all schools', async () => {
    const harness = await RouterTestingHarness.create('/ib/bgr/overview');

    const expectTheme = (
      primary: string,
      logo: string,
      shield: string | null = 'images/logos/group/group-shield.svg',
    ) => {
      const sidebar = harness.routeNativeElement!.querySelector('#dashboard-sidebar')!;
      expect(sidebar.parentElement!.style.getPropertyValue('--school-primary')).toBe(primary);
      expect(sidebar.querySelector('a img')?.getAttribute('src')).toBe(logo);
      const badge = sidebar.querySelector('app-school-badge')!;
      expect(badge.querySelector('img')?.getAttribute('src') ?? null).toBe(shield);
      if (!shield) expect(badge.querySelector('app-icon')).toBeTruthy();
    };

    expectTheme('#005ca9', 'images/logos/bgr/bgr2.svg');
    await harness.navigateByUrl('/ib/bge/overview');
    expectTheme('#fbbb16', 'images/logos/bge/bge-logo.png');
    await harness.navigateByUrl('/ib/all/overview');
    expectTheme('#002852', 'images/logos/group/group.svg');
  });

  it('opens Schools from the sidebar and closes the mobile navigation', async () => {
    const harness = await RouterTestingHarness.create('/ib/bge/overview');
    await harness.fixture.whenStable();
    const el = harness.routeNativeElement!;
    el.querySelector<HTMLButtonElement>('button[aria-label="Open navigation"]')!.click();
    await harness.fixture.whenStable();
    expect(el.querySelector('#dashboard-sidebar')?.classList.contains('translate-x-0')).toBe(true);

    el.querySelector<HTMLButtonElement>('button[aria-controls="submenu-settings"]')!.click();
    await harness.fixture.whenStable();
    el.querySelector<HTMLAnchorElement>('a[href$="/settings/schools"]')!.click();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/ib/bge/settings/schools');
    expect(el.querySelector('h1')?.textContent).toBe('Schools');
    expect(el.querySelector('#dashboard-sidebar')?.classList.contains('translate-x-0')).toBe(false);
    expect(el.querySelector('a[href$="/overview"]')?.getAttribute('aria-current')).toBeNull();
  });
});
