import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { EChartsCoreOption } from 'echarts/core';

import { ResultsService } from '../../../core/results/results.service';
import { sampleResponse } from '../../../core/results/testing';
import { Chart } from '../../../shared/charts/chart';
import { Subjects } from './subjects';

@Component({ selector: 'app-chart', template: '' })
class ChartStub {
  readonly options = input.required<EChartsCoreOption>();
  readonly label = input('');
  readonly height = input('');
}

it('aligns subjects across sessions and preserves missing and zero value added', async () => {
  const latest = sampleResponse();
  const older = sampleResponse({ session: latest.sessions[1] });
  older.analysis!.subjects = older.analysis!.subjects.slice(0, 1);
  older.analysis!.subjects[0].stats.combined!.average_va = 0;
  const analysis = vi.fn().mockResolvedValueOnce(latest).mockResolvedValueOnce(older);

  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'ib/:school/subjects', component: Subjects }]),
      { provide: ResultsService, useValue: { analysis } },
    ],
  });
  TestBed.overrideComponent(Subjects, {
    remove: { imports: [Chart] },
    add: { imports: [ChartStub] },
  });

  const harness = await RouterTestingHarness.create('/ib/bge/subjects');
  await harness.fixture.whenStable();
  const page = harness.routeNativeElement!;

  expect(analysis.mock.calls).toEqual([['bge'], ['bge', latest.sessions[1]]]);
  expect([...page.querySelectorAll('tbody tr')].map((row) =>
    [...row.children].map((cell) => cell.textContent?.trim()),
  )).toEqual([
    ['Summer 2025-2026', '−0.33', '+1.50'],
    ['Mock 2025-2026', '0.00', '–'],
  ]);

  await harness.navigateByUrl('/ib/bge/subjects?pathway=cp');
  expect(page.querySelector('thead')?.textContent).toContain('Eng HL');
  expect(page.querySelector('thead')?.textContent).not.toContain('Mat SL AA');
  expect(analysis).toHaveBeenCalledTimes(2);
});
