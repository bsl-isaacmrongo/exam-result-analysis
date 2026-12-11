import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { CURRICULA } from '../curriculum/curricula';

/** Branded frame for signed-out pages. */
@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main
      class="grid min-h-dvh grid-rows-[auto_1fr] bg-white text-(--login-primary) [--login-primary:#002852] [--login-secondary:#656e7d] lg:grid-cols-[58%_42%] lg:grid-rows-1"
    >
      <div
        class="relative isolate flex min-h-56 flex-col overflow-hidden bg-(--login-secondary) px-6 py-7 sm:min-h-64 sm:px-12 lg:justify-between lg:gap-8 lg:pt-[clamp(2rem,7dvh,6rem)] lg:pr-[11vw] lg:pb-[clamp(2rem,7dvh,6rem)] lg:pl-[5vw] lg:[clip-path:polygon(0_0,100%_0,83%_100%,0_100%)]"
      >
        <div
          aria-hidden="true"
          class="absolute inset-0 -z-10 bg-(--login-primary) lg:[clip-path:polygon(0_0,calc(100%_-_12px)_0,calc(83%_-_12px)_100%,0_100%)]"
        >
          <img
            src="images/login%20bg.jpeg"
            alt=""
            fetchpriority="high"
            class="absolute inset-0 h-full w-full object-cover object-[58%_64%]"
          />
          <div
            class="absolute inset-0 bg-linear-to-br from-[#002852]/95 via-[#002852]/45 to-[#002852]/15"
          ></div>
        </div>

        <img
          src="images/logos/group-logo-4.svg"
          alt="Braeburn Group"
          class="h-auto w-48 max-w-full self-start rounded-lg bg-white px-3 py-2 lg:w-64 lg:px-4 lg:py-3"
        />
        <div class="mt-6 lg:mt-0">
          <div aria-hidden="true" class="mb-4 h-1 w-12 rounded-full bg-white/75 lg:mb-6"></div>
          <p
            class="max-w-[13ch] text-3xl font-semibold leading-tight tracking-tight text-white lg:text-[clamp(2.75rem,4.25vw,5rem)]"
          >
            Exam Results<br />Analysis
          </p>
        </div>
        <ul
          class="mt-6 flex max-w-full flex-wrap items-center gap-x-5 gap-y-3 text-sm font-semibold text-white sm:text-base lg:mt-0"
          aria-label="Curricula"
        >
          @for (curriculum of curricula; track curriculum.slug) {
            <li class="flex items-center gap-1.5 whitespace-nowrap sm:gap-2.5">
              <img
                [src]="curriculum.imageUrl"
                alt=""
                class="h-7 rounded-full sm:h-9"
                [class]="curriculum.slug === 'btec'
                  ? 'w-10 bg-white object-contain px-1 sm:w-12'
                  : 'w-7 object-cover sm:w-9'"
              />
              {{ curriculum.name }}
            </li>
          }
        </ul>
      </div>

      <div class="flex flex-col">
        <router-outlet />

        <footer class="px-6 pb-7 text-center text-xs text-(--login-secondary)">
          Access is limited to provisioned staff accounts.
        </footer>
      </div>
    </main>
  `,
})
export class AuthLayout {
  protected readonly curricula = CURRICULA;
}
