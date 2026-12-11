import { ChangeDetectionStrategy, Component } from '@angular/core';

import { Icon } from '../../../shared/ui/icon';

@Component({
  selector: 'app-igcse-overview',
  imports: [Icon],
  templateUrl: './overview.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IgcseOverview {}
