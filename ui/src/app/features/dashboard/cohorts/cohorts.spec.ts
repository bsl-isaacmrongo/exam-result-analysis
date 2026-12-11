import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { ResultsService } from '../../../core/results/results.service';
import { sampleResponse } from '../../../core/results/testing';
import { Chart } from '../../../shared/charts/chart';
import { Cohorts } from './cohorts';

@Component({ selector: 'app-chart', template: '' })
class ChartStub {
  readonly options = input.required<unknown>();
  readonly label = input('');
  readonly height = input('');
}

it('compares the previous cohort by default and updates the table for programme and session selections', async () => {
  const latest = sampleResponse();
  const previous = sampleResponse({ session: latest.sessions[1] });
  previous.analysis!.summary.combined.average_va = null;
  const analysis = vi.fn().mockResolvedValueOnce(latest).mockResolvedValueOnce(previous);

  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'ib/:school/cohorts', component: Cohorts }]),
      { provide: ResultsService, useValue: { analysis } },
    ],
  });
  TestBed.overrideComponent(Cohorts, {
    remove: { imports: [Chart] },
    add: { imports: [ChartStub] },
  });

  const harness = await RouterTestingHarness.create('/ib/bge/cohorts');
  await harness.fixture.whenStable();
  const page = harness.routeNativeElement!;
  await vi.waitFor(() => {
    harness.detectChanges();
    expect(page.querySelector('[aria-labelledby="cohort-summary"] table')).toBeTruthy();
  });
  const table = page.querySelector('[aria-labelledby="cohort-summary"] table')!;
  expect(analysis.mock.calls).toEqual([['bge', null], ['bge', latest.sessions[1]]]);
  expect(table.querySelector('thead')?.textContent).toContain('DP diploma rate');
  expect(table.querySelector('thead')?.textContent).toContain('CP certificate rate');
  expect(table.querySelector('tbody tr:last-child')?.textContent).toContain('Mock 2025-2026');
  expect(table.querySelector('tbody tr:last-child td:nth-last-child(2)')?.textContent?.trim()).toBe('–');
  expect(page.querySelector('[aria-labelledby="cohort-baseline"] table')?.textContent).toContain('100–109');

  await harness.navigateByUrl('/ib/bge/cohorts?pathway=cp');
  expect(table.querySelector('thead')?.textContent).not.toContain('DP diploma rate');
  expect(table.querySelector('thead')?.textContent).toContain('CP certificate rate');
  expect(analysis).toHaveBeenCalledTimes(2);

  page.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
  await harness.fixture.whenStable();
  await vi.waitFor(() => {
    harness.detectChanges();
    expect(page.querySelectorAll('[aria-labelledby="cohort-summary"] tbody tr')).toHaveLength(1);
  });
});
