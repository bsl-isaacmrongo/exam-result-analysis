import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  ActivatedRoute,
  ActivatedRouteSnapshot,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter, map } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { injectSignOut } from '../auth/sign-out';
import { displayName, userInitials } from '../auth/user-display';
import { findCurriculum } from '../curriculum/curricula';
import { ALL_SCHOOLS } from '../school/school.models';
import { SchoolBadge } from '../school/school-badge';
import { GROUP_THEME, schoolTheme } from '../school/school-theme';
import { SchoolPicker } from '../school/school-picker';
import { SchoolService } from '../school/school.service';
import { Icon, IconName } from '../../shared/ui/icon';

interface NavItem {
  path: string;
  label: string;
  icon: IconName;
  children?: readonly NavItem[];
}

const NAV_SECTIONS: readonly { title: string; items: readonly NavItem[] }[] = [
  {
    title: 'Workspace',
    items: [
      { path: 'overview', label: 'Overview', icon: 'overview' },
      { path: 'subjects', label: 'Subjects', icon: 'subjects' },
      { path: 'cohorts', label: 'Cohorts', icon: 'cohorts' },
      { path: 'students', label: 'Student results', icon: 'students' },
      { path: 'reports', label: 'Reports', icon: 'reports' },
    ],
  },
  {
    title: 'Manage',
    items: [
      { path: 'imports', label: 'Data imports', icon: 'imports' },
      { path: 'team-access', label: 'Team & Access', icon: 'users' },
      {
        path: 'settings',
        label: 'Settings',
        icon: 'settings',
        children: [{ path: 'schools', label: 'Schools', icon: 'school' }],
      },
    ],
  },
];

/** Sidebar + top bar shell for one curriculum and school's analysis pages (`/:curriculum/:school/...`). */
@Component({
  selector: 'app-dashboard-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, SchoolPicker, SchoolBadge],
  templateUrl: './dashboard.layout.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeOverlays()',
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class DashboardLayout {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly schoolService = inject(SchoolService);
  private readonly userMenuRef = viewChild<ElementRef<HTMLElement>>('userMenu');
  private readonly schoolPicker = viewChild.required(SchoolPicker);

  protected readonly navSections = NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) =>
      this.route.routeConfig?.children?.some((child) => child.path === item.path),
    ),
  }));
  protected readonly sidebarOpen = signal(false);
  protected readonly userMenuOpen = signal(false);
  /** Path of the top-level page currently shown, e.g. `settings`. */
  protected readonly activeSection = signal(this.currentSection());
  /** Parent menus whose sub-menus are expanded. */
  protected readonly expandedMenus = signal<ReadonlySet<string>>(
    new Set(hasChildren(this.activeSection()) ? [this.activeSection()] : []),
  );
  protected readonly signOutAction = injectSignOut();

  protected readonly curriculum = toSignal(
    this.route.paramMap.pipe(map((params) => findCurriculum(params.get('curriculum')))),
    { initialValue: findCurriculum(this.route.snapshot.paramMap.get('curriculum')) },
  );

  protected readonly schoolCode = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('school') ?? '')),
    { initialValue: this.route.snapshot.paramMap.get('school') ?? '' },
  );

  protected readonly theme = computed(() => schoolTheme(this.schoolCode()) ?? GROUP_THEME);

  /** Display info for the current school; the guard has already loaded the list. */
  protected readonly school = computed(() => {
    const code = this.schoolCode();
    const slug = this.curriculum()?.slug;
    const schools = (slug && this.schoolService.cached(slug)) || [];
    if (code === ALL_SCHOOLS) {
      const count = schools.length;
      return {
        name: 'All schools',
        detail: `${count} ${count === 1 ? 'school' : 'schools'} combined`,
      };
    }
    const school = schools.find((s) => s.code === code);
    return { name: school?.name ?? code.toUpperCase(), detail: code.toUpperCase() };
  });

  /** `label` from the deepest active child route, for the breadcrumb. */
  protected readonly pageLabel = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.currentLabel()),
    ),
    { initialValue: this.currentLabel() },
  );

  protected readonly userName = computed(() => displayName(this.auth.user()));
  protected readonly initials = computed(() => userInitials(this.auth.user()));
  protected readonly role = computed(() => this.auth.user()?.role ?? '');

  constructor() {
    // Close the mobile drawer and menus after any navigation.
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.closeOverlays();
        const section = this.currentSection();
        this.activeSection.set(section);
        if (hasChildren(section)) this.setMenuExpanded(section, true);
      });
  }

  protected isMenuExpanded(path: string): boolean {
    return this.expandedMenus().has(path);
  }

  protected toggleMenu(path: string): void {
    this.setMenuExpanded(path, !this.isMenuExpanded(path));
  }

  protected changeSchool(): void {
    const curriculum = this.curriculum();
    if (!curriculum) return;
    this.closeOverlays();
    this.schoolPicker().open(curriculum, this.schoolCode());
  }

  protected closeOverlays(): void {
    this.sidebarOpen.set(false);
    this.userMenuOpen.set(false);
  }

  protected onDocumentClick(event: MouseEvent): void {
    const menu = this.userMenuRef()?.nativeElement;
    if (this.userMenuOpen() && menu && !menu.contains(event.target as Node)) {
      this.userMenuOpen.set(false);
    }
  }

  private currentLabel(): string {
    let snapshot: ActivatedRouteSnapshot | null = this.route.snapshot;
    let label = '';
    while (snapshot) {
      label = (snapshot.data['label'] as string | undefined) ?? label;
      snapshot = snapshot.firstChild;
    }
    return label;
  }

  private currentSection(): string {
    return this.route.snapshot.firstChild?.routeConfig?.path ?? '';
  }

  private setMenuExpanded(path: string, expanded: boolean): void {
    this.expandedMenus.update((menus) => {
      if (menus.has(path) === expanded) return menus;
      const next = new Set(menus);
      if (expanded) next.add(path);
      else next.delete(path);
      return next;
    });
  }
}

function hasChildren(path: string): boolean {
  return NAV_SECTIONS.some((section) =>
    section.items.some((item) => item.path === path && !!item.children?.length),
  );
}
