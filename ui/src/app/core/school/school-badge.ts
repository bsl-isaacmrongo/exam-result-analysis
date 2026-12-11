import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

import { Icon } from '../../shared/ui/icon';
import { ALL_SCHOOLS } from './school.models';
import { schoolTheme } from './school-theme';

@Component({
  selector: 'app-school-badge',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid shrink-0 place-items-center overflow-hidden', 'aria-hidden': 'true' },
  template: `
    @if (theme(); as school) {
      <img
        [src]="school.shield"
        [style.background-color]="school.logoBackground"
        alt=""
        class="h-full w-full object-contain p-0.5"
        (error)="failedImage.set(school.shield)"
      />
    } @else {
      <app-icon [name]="code() === allSchools ? 'all-schools' : 'school'" class="size-[1.1rem]" />
    }
  `,
})
export class SchoolBadge {
  readonly code = input.required<string>();
  protected readonly allSchools = ALL_SCHOOLS;
  protected readonly failedImage = signal<string | null>(null);
  protected readonly theme = computed(() => {
    const theme = schoolTheme(this.code());
    return theme?.shield === this.failedImage() ? undefined : theme;
  });
}
