import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { SortableOrientation } from '../types';
import { cn } from '../tw-merge/tw-merge';
import { IconComponent } from '../icon/icon.component';

export type { SortableOrientation };

/** Context passed to `<ng-template plySortableItem>`. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface SortableItemContext<T = any> {
  $implicit: T;
  item: T;
  index: number;
  grabbed: boolean;
}

/**
 * Custom item template for {@link SortableComponent}.
 *
 * @example
 * <ply-sortable [(items)]="steps">
 *   <ng-template plySortableItem let-step let-i="index">
 *     <span>{{ i + 1 }}. {{ step.title }}</span>
 *   </ng-template>
 * </ply-sortable>
 */
@Directive({
  selector: '[plySortableItem]',
  standalone: true,
})
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class SortableItemDirective<T = any> {
  readonly template = inject(TemplateRef<SortableItemContext<T>>);

  static ngTemplateContextGuard<T>(
    _dir: SortableItemDirective<T>,
    _ctx: unknown,
  ): _ctx is SortableItemContext<T> {
    return true;
  }
}

/**
 * Free MIT accessible drag-and-drop reorderable list powered by `@angular/cdk/drag-drop`
 * with full keyboard reordering (`Space` to pick up / drop, Arrow keys to move, `Escape`
 * to cancel, `Alt+Arrow` quick swap) and screen-reader `LiveAnnouncer` feedback.
 *
 * @example
 * <ply-sortable [(items)]="pipelineSteps" showHandle (reordered)="onReorder($event)">
 *   <ng-template plySortableItem let-step>
 *     <span class="font-medium">{{ step.label }}</span>
 *   </ng-template>
 * </ply-sortable>
 */
@Component({
  selector: 'ply-sortable',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CdkDropList, CdkDrag, CdkDragHandle, IconComponent],
  templateUrl: './sortable.component.html',
  host: { '[class]': 'hostCls()' },
})
export class SortableComponent<T = unknown> {
  private readonly announcer = inject(LiveAnnouncer);

  /** Extra host classes merged via `cn()`. */
  readonly extraClass = input('', { alias: 'class' });

  /** Ordered items array. Two-way bindable (`[(items)]`). */
  readonly items = model<T[]>([]);

  /** Property name or callback used for stable `@for` tracking and announcements. */
  readonly trackKey = input<string>('id');

  /** Property name read as human label when no custom `plySortableItem` template is projected. */
  readonly labelKey = input<string>('label');

  /** Axis direction (`'vertical' | 'horizontal'`). */
  readonly orientation = input<SortableOrientation>('vertical');

  /** Renders a built-in drag handle icon on each item when true. */
  readonly showHandle = input(false, { transform: booleanAttribute });

  /** Disables pointer and keyboard reordering. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Accessible label for the reorderable list. */
  readonly ariaLabel = input('Reorderable list');

  /** Emits `{ previousIndex, currentIndex, items }` after a pointer or keyboard move commits. */
  readonly reordered = output<{ previousIndex: number; currentIndex: number; items: T[] }>();

  protected readonly itemTemplate = contentChild(SortableItemDirective<T>);

  /** Currently keyboard-grabbed item index (`null` when idle). */
  readonly grabbedIndex = signal<number | null>(null);
  private snapshotBeforeGrab: T[] | null = null;
  private startGrabIndex: number | null = null;

  protected readonly hostCls = computed(() => cn('block w-full', this.extraClass()));

  protected readonly listCls = computed(() =>
    cn(
      'flex gap-2',
      this.orientation() === 'horizontal' ? 'flex-row flex-wrap items-center' : 'flex-col',
    ),
  );

  trackItem(index: number, item: T): unknown {
    if (item && typeof item === 'object') {
      const k = (item as Record<string, unknown>)[this.trackKey()];
      if (k !== undefined) return k;
    }
    return item ?? index;
  }

  itemLabel(item: T, index: number): string {
    if (typeof item === 'string' || typeof item === 'number') return String(item);
    if (item && typeof item === 'object') {
      const rec = item as Record<string, unknown>;
      const val = rec[this.labelKey()] ?? rec['title'] ?? rec['name'];
      if (val !== undefined) return String(val);
    }
    return `Item ${index + 1}`;
  }

  itemContext(item: T, index: number): SortableItemContext<T> {
    return {
      $implicit: item,
      item,
      index,
      grabbed: this.grabbedIndex() === index,
    };
  }

  onDrop(event: CdkDragDrop<T[]>): void {
    if (this.disabled() || event.previousIndex === event.currentIndex) return;
    const next = [...this.items()];
    moveItemInArray(next, event.previousIndex, event.currentIndex);
    this.items.set(next);
    this.reordered.emit({
      previousIndex: event.previousIndex,
      currentIndex: event.currentIndex,
      items: next,
    });
    const moved = next[event.currentIndex];
    void this.announcer.announce(
      `Moved ${this.itemLabel(moved, event.currentIndex)} to position ${event.currentIndex + 1} of ${next.length}.`,
    );
  }

  onItemKeydown(event: KeyboardEvent, index: number): void {
    if (this.disabled()) return;
    const list = this.items();
    if (list.length <= 1) return;

    const isVertical = this.orientation() === 'vertical';
    const prevKey = isVertical ? 'ArrowUp' : 'ArrowLeft';
    const nextKey = isVertical ? 'ArrowDown' : 'ArrowRight';

    // Alt + Arrow quick reorder without entering grab mode
    if (event.altKey && (event.key === prevKey || event.key === nextKey)) {
      event.preventDefault();
      const target = event.key === prevKey ? index - 1 : index + 1;
      if (target < 0 || target >= list.length) return;
      this.swapAndFocus(index, target, event.currentTarget as HTMLElement, true);
      return;
    }

    // Space toggles keyboard grab mode
    if (event.key === ' ') {
      event.preventDefault();
      const active = this.grabbedIndex();
      if (active === null) {
        this.snapshotBeforeGrab = [...list];
        this.startGrabIndex = index;
        this.grabbedIndex.set(index);
        void this.announcer.announce(
          `Picked up ${this.itemLabel(list[index], index)}. Use arrow keys to move, Space to drop, Escape to cancel.`,
        );
      } else {
        const from = this.startGrabIndex ?? active;
        this.grabbedIndex.set(null);
        this.snapshotBeforeGrab = null;
        this.startGrabIndex = null;
        if (from !== index) {
          this.reordered.emit({ previousIndex: from, currentIndex: index, items: this.items() });
        }
        void this.announcer.announce(
          `Dropped ${this.itemLabel(list[index], index)} at position ${index + 1} of ${list.length}.`,
        );
      }
      return;
    }

    if (this.grabbedIndex() === index) {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (this.snapshotBeforeGrab) {
          this.items.set(this.snapshotBeforeGrab);
        }
        this.grabbedIndex.set(null);
        this.snapshotBeforeGrab = null;
        this.startGrabIndex = null;
        void this.announcer.announce('Reorder cancelled.');
        return;
      }

      if (event.key === prevKey || event.key === nextKey) {
        event.preventDefault();
        const target = event.key === prevKey ? index - 1 : index + 1;
        if (target < 0 || target >= list.length) return;
        this.grabbedIndex.set(target);
        this.swapAndFocus(index, target, event.currentTarget as HTMLElement, false);
      }
    }
  }

  private swapAndFocus(
    from: number,
    to: number,
    rowEl: HTMLElement | null,
    emitImmediately: boolean,
  ): void {
    const next = [...this.items()];
    moveItemInArray(next, from, to);
    this.items.set(next);
    if (emitImmediately) {
      this.reordered.emit({ previousIndex: from, currentIndex: to, items: next });
    }
    void this.announcer.announce(
      `${this.itemLabel(next[to], to)}, position ${to + 1} of ${next.length}.`,
    );
    const parent = rowEl?.parentElement;
    if (parent) {
      queueMicrotask(() => {
        const rows = parent.querySelectorAll<HTMLElement>('[data-ply-sortable-row]');
        rows[to]?.focus();
      });
    }
  }
}
