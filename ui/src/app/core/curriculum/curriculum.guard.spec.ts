import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';

import { curriculumGuard } from './curriculum.guard';

describe('curriculumGuard', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  function run(slug: string): unknown {
    const route = { paramMap: convertToParamMap({ curriculum: slug }) } as ActivatedRouteSnapshot;
    return TestBed.runInInjectionContext(() => curriculumGuard(route, {} as RouterStateSnapshot));
  }

  it.each(['ib', 'igcse'])('allows %s', (slug) => {
    expect(run(slug)).toBe(true);
  });

  it.each(['a-level', 'btec', 'unknown'])('sends %s to the curriculum picker', (slug) => {
    const result = run(slug);
    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/curricula');
  });
});
