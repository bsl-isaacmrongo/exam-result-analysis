import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, defer, map, of, startWith, switchMap } from 'rxjs';

import { injectAnalysis } from '../../../core/results/analysis-state';
import { AnalysisToolbar } from '../../../core/results/analysis-toolbar';
import { Analysis, ExamSession, sessionLabel, sessionParam } from '../../../core/results/results.models';
import { ResultsService } from '../../../core/results/results.service';
import { Chart } from '../../../shared/charts/chart';
import { cohortTrendOption } from '../../../shared/charts/chart-options';
import { Icon } from '../../../shared/ui/icon';
import { formatVa } from '../../../shared/ui/va';

type Cohort = { session: ExamSession; analysis: Analysis | null };

@Component({
  selector: 'app-cohorts',
  imports: [AnalysisToolbar, Chart, DecimalPipe, Icon, RouterLink],
  templateUrl: './cohorts.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Cohorts {
  protected readonly state = injectAnalysis();
  private readonly results = inject(ResultsService);
  private readonly selection = signal<{ school: string; primary: string; ids: string[] } | null>(null);
  private readonly retryCount = signal(0);

  protected readonly options = computed(() => {
    const primary = this.state.session();
    return this.state.sessions().filter((session) => !primary || sessionParam(session) !== sessionParam(primary));
  });

  protected readonly selected = computed(() => {
    const primary = this.state.session();
    if (!primary) return [];
    const selection = this.selection();
    if (selection?.school === this.state.school() && selection.primary === sessionParam(primary)) {
      return this.options().filter((session) => selection.ids.includes(sessionParam(session)));
    }
    const previous = this.options().find((session) => sessionParam(session) < sessionParam(primary));
    return previous ? [previous] : [];
  });

  private readonly request = computed(() => {
    const response = this.state.response();
    if (this.state.loading() || this.state.error() || !response?.session ||
        response.school !== this.state.school()) return null;
    return { response, sessions: this.selected(), retry: this.retryCount() };
  });

  protected readonly comparison = toSignal(
    toObservable(this.request).pipe(
      switchMap((request) => {
        if (!request) return of(null);
        const { response, sessions } = request;
        return defer(() => Promise.all(sessions.map(async (session): Promise<Cohort> => ({
          session,
          analysis: (await this.results.analysis(response.school, session)).analysis,
        })))).pipe(
          map((others) => ({
            request,
            status: 'ready' as const,
            cohorts: [{ session: response.session!, analysis: response.analysis }, ...others],
          })),
          startWith({ request, status: 'loading' } as const),
          catchError(() => of({ request, status: 'error' } as const)),
        );
      }),
    ),
    { initialValue: null },
  );

  protected readonly current = computed(() => {
    const comparison = this.comparison();
    return comparison?.request === this.request() ? comparison : null;
  });

  protected readonly report = computed(() => {
    const comparison = this.current();
    if (comparison?.status !== 'ready') return null;
    const pathway = this.state.pathway();
    const showDp = pathway !== 'cp';
    const showCp = pathway !== 'dp';
    const rows = comparison.cohorts.map(({ session, analysis }, index) => {
      const summary = analysis?.summary[pathway];
      return {
        id: sessionParam(session),
        label: sessionLabel(session),
        primary: index === 0,
        candidates: summary?.candidates ?? null,
        matched: summary?.matched ?? null,
        coverage: summary?.candidates ? (100 * summary.matched) / summary.candidates : null,
        grade: summary?.average_grade ?? null,
        va: summary?.average_va ?? null,
        diplomaRate: analysis?.summary.dp.diploma?.rate ?? null,
        diplomaPoints: analysis?.summary.dp.average_points ?? null,
        certificateRate: analysis?.summary.cp.certificate?.rate ?? null,
      };
    });
    const chronological = [...rows].sort((a, b) => a.id.localeCompare(b.id));
    const labels = chronological.map((row) => row.label);
    const awardSeries = [
      ...(showDp ? [{ name: 'DP diploma', values: chronological.map((row) => row.diplomaRate) }] : []),
      ...(showCp ? [{ name: 'CP certificate', values: chronological.map((row) => row.certificateRate) }] : []),
    ];
    const trends = [
      { title: 'Award rates', series: awardSeries, unit: '%' },
      { title: 'Average subject grade', series: [{ name: 'Average grade', values: chronological.map((row) => row.grade) }], unit: '' },
      { title: 'Average value added', series: [{ name: 'Value added', values: chronological.map((row) => row.va) }], unit: '' },
    ].map(({ title, series, unit }) => ({
      title,
      option: series.some(({ values }) => values.some((value) => value !== null))
        ? cohortTrendOption(labels, series, unit)
        : null,
    }));
    const bandsByCohort = comparison.cohorts.map(({ analysis }) => new Map(
      analysis?.baseline_bands.map((band) => [band.band, band.stats[pathway]]),
    ));
    const bandNames = new Set(bandsByCohort.flatMap((bands) => [...bands.keys()]));
    const bands = [...bandNames].map((name) => ({
      name,
      values: bandsByCohort.map((bands) => bands.get(name)),
    })).filter(({ values }) => values.some((stats) => stats?.candidates));
    return { rows, trends, bands, showDp, showCp };
  });

  protected readonly label = sessionLabel;
  protected readonly param = sessionParam;
  protected readonly formatVa = formatVa;

  protected toggle(session: ExamSession, checked: boolean): void {
    const primary = this.state.session();
    if (!primary) return;
    const id = sessionParam(session);
    const selected = this.selected().map(sessionParam);
    this.selection.set({
      school: this.state.school(),
      primary: sessionParam(primary),
      ids: checked ? [...selected, id] : selected.filter((value) => value !== id),
    });
  }

  protected retry(): void {
    this.retryCount.update((count) => count + 1);
  }
}
