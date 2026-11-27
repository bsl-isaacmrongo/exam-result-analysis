import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, catchError, defer, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';

import { AnalysisToolbar } from '../../../core/results/analysis-toolbar';
import {
  ExamSession,
  Pathway,
  SubjectRow,
  sessionLabel,
  sessionParam,
} from '../../../core/results/results.models';
import { ResultsService } from '../../../core/results/results.service';
import { Chart } from '../../../shared/charts/chart';
import { subjectComparisonOption } from '../../../shared/charts/chart-options';
import { Icon } from '../../../shared/ui/icon';
import { formatVa, vaTone } from '../../../shared/ui/va';

interface SessionSubjects {
  session: ExamSession;
  subjects: SubjectRow[];
}

type ComparisonState =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; sessions: SessionSubjects[]; threshold: number };

@Component({
  selector: 'app-subjects',
  imports: [AnalysisToolbar, Chart, Icon, RouterLink],
  templateUrl: './subjects.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Subjects {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly results = inject(ResultsService);
  private readonly retry = new Subject<void>();

  protected readonly state = toSignal(
    this.route.paramMap.pipe(
      map((params) => params.get('school') ?? ''),
      distinctUntilChanged(),
      switchMap((school) =>
        this.retry.pipe(
          startWith(undefined),
          switchMap(() =>
            defer(() => this.load(school)).pipe(
              startWith({ status: 'loading' } as const),
              catchError(() => of({ status: 'error' } as const)),
            ),
          ),
        ),
      ),
    ),
    { initialValue: { status: 'loading' } as const },
  );

  private readonly query = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  protected readonly pathway = computed<Pathway>(() => {
    const value = this.query().get('pathway');
    return value === 'dp' || value === 'cp' ? value : 'combined';
  });

  protected readonly comparison = computed(() => {
    const state = this.state();
    if (state.status !== 'ready') return null;
    const pathway = this.pathway();
    const subjects = new Map<string, SubjectRow>();
    const results = state.sessions.map(({ session, subjects: rows }) => {
      const values = new Map<string, number | null>();
      for (const row of rows) {
        const stats = row.stats[pathway];
        if (!stats) continue;
        if (!subjects.has(row.key)) subjects.set(row.key, row);
        values.set(row.key, stats.average_va);
      }
      return { session, values };
    });
    const columns = [...subjects.values()].sort(
      (a, b) => a.group - b.group || a.subject_name.localeCompare(b.subject_name) ||
        a.label.localeCompare(b.label),
    );
    const rows = results.map(({ session, values }) => ({
      id: sessionParam(session),
      label: sessionLabel(session),
      values: columns.map(({ key }) => values.get(key) ?? null),
    }));
    const chartColumns = columns
      .map((column, index) => ({ label: column.label, index }))
      .filter(({ index }) => rows.some((row) => row.values[index] !== null));
    const chartRows = rows
      .map(({ label, values }) => ({ label, values: chartColumns.map(({ index }) => values[index]) }))
      .filter(({ values }) => values.some((value) => value !== null));
    return {
      rows,
      columns,
      threshold: state.threshold,
      chartWidth: chartColumns.length * 54 + 72,
      chart: chartRows.length
        ? subjectComparisonOption(chartColumns.map(({ label }) => label), chartRows)
        : null,
    };
  });

  protected readonly formatVa = formatVa;
  protected readonly tone = vaTone;

  protected reload(): void {
    this.retry.next();
  }

  protected setPathway(pathway: Pathway): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { pathway: pathway === 'combined' ? null : pathway },
      queryParamsHandling: 'merge',
    });
  }

  private async load(school: string): Promise<ComparisonState> {
    const latest = await this.results.analysis(school);
    const sessions = await Promise.all(
      latest.sessions.map(async (session) => {
        const response = latest.session && sessionParam(session) === sessionParam(latest.session)
          ? latest
          : await this.results.analysis(school, session);
        return { session, subjects: response.analysis?.subjects ?? [] };
      }),
    );
    return { status: 'ready', sessions, threshold: latest.analysis?.va_threshold ?? 1 };
  }
}
