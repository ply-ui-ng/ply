import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  effect,
  input,
  model,
} from '@angular/core';
import { ThoughtStep, ThoughtTraceStatus } from '../types';
import { cn } from '../tw-merge/tw-merge';
import { IconComponent } from '../icon/icon.component';

export type { ThoughtStep, ThoughtTraceStatus };

/**
 * Collapsible AI reasoning / chain-of-thought disclosure panel with step timeline,
 * live streaming pulse, duration summary, and optional auto-collapse on completion.
 *
 * @example
 * <ply-thought-trace
 *   [status]="thinking() ? 'streaming' : 'done'"
 *   [durationSeconds]="4"
 *   [steps]="steps">
 * </ply-thought-trace>
 */
@Component({
  selector: 'ply-thought-trace',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  templateUrl: './thought-trace.component.html',
  host: { '[class]': 'hostCls()' },
})
export class ThoughtTraceComponent {
  private static nextId = 0;

  protected readonly panelId = `ply-thought-panel-${++ThoughtTraceComponent.nextId}`;

  /** Extra host classes merged via `cn()`. */
  readonly extraClass = input('', { alias: 'class' });

  /** Current reasoning lifecycle (`'streaming' | 'done'`). */
  readonly status = input<ThoughtTraceStatus>('done');

  /** Total reasoning duration in seconds shown once `status` reaches `'done'`. */
  readonly durationSeconds = input<number | null>(null);

  /** Structured reasoning steps shown inside the disclosure panel. */
  readonly steps = input<ThoughtStep[]>([]);

  /** Optional custom header label overriding the default `"Thinking…"` / `"Thought for Ns"` copy. */
  readonly summary = input('');

  /** Automatically collapses the disclosure body when `status` transitions from `'streaming'` to `'done'`. */
  readonly autoCollapse = input(true, { transform: booleanAttribute });

  /** Two-way bindable open/expanded state. */
  readonly expanded = model(false);

  private previousStatus: ThoughtTraceStatus | null = null;

  protected readonly hostCls = computed(() =>
    cn(
      'block rounded-xl border border-slate-200/90 bg-white/90 text-start dark:border-slate-700/90 dark:bg-slate-800/80',
      this.extraClass(),
    ),
  );

  readonly headerText = computed(() => {
    const custom = this.summary().trim();
    if (custom) return custom;
    if (this.status() === 'streaming') return 'Thinking…';
    const secs = this.durationSeconds();
    if (secs !== null && secs !== undefined && Number.isFinite(secs)) {
      return `Thought for ${secs}s`;
    }
    return 'Reasoning trace';
  });

  constructor() {
    effect(() => {
      const curr = this.status();
      if (this.previousStatus === null) {
        if (curr === 'streaming' && !this.expanded()) {
          this.expanded.set(true);
        }
      } else if (this.previousStatus === 'streaming' && curr === 'done' && this.autoCollapse()) {
        this.expanded.set(false);
      } else if (this.previousStatus === 'done' && curr === 'streaming') {
        this.expanded.set(true);
      }
      this.previousStatus = curr;
    });
  }

  toggle(): void {
    this.expanded.update((open) => !open);
  }
}
