import { CommonModule } from '@angular/common';
import { Component, input, computed ,
  ChangeDetectionStrategy
} from '@angular/core';
import { BaseBadgeAddon } from './ply-badge-addon.directive';
import { BadgeColor, BadgeSize, BadgeShape } from "../types";
import { cn } from '../tw-merge/tw-merge';

/**
 * A configurable badge component to display tiny statuses, counts, or tags.
 * 
 * @example
 * <ply-badge color="danger" size="sm" shape="rectangular">New</ply-badge>
 */
@Component({
  selector: 'ply-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, BaseBadgeAddon],
  templateUrl: './badge.component.html',
  host: { '[class]': 'hostCls()' },
})
export class BadgeComponent {
  /** Extra host classes merged via `cn()`. */
  readonly extraClass = input('', { alias: 'class' });

  /** The visual color mapping. Defaults to 'primary'. `null` renders the neutral default. */
  readonly color = input<BadgeColor | null>('primary');
  
  /** The size of the badge. Defaults to 'md'. */
  readonly size = input<BadgeSize>('md');
  
  /** The shape (roundness) of the badge. Defaults to 'circle' (pill). */
  readonly shape = input<BadgeShape>('circle');

  protected readonly hostCls = computed(() => cn('inline-flex', this.extraClass()));

  readonly badgeClasses = computed(() => {
    const classes = [
      'inline-flex', 'w-fit', 'h-6', 'gap-1', 'border', 'border-transparent',
      'justify-center', 'items-center', 'px-3', 'text-xs!',
      'whitespace-nowrap', 'text-white', 'bg-slate-400'
    ];

    // Shape
    const shape = this.shape();
    if (shape === 'rectangular') {
      classes.push('rounded-md');
    } else if (shape === 'rounded') {
      classes.push('rounded-[var(--ply-radius)]');
    } else {
      classes.push('rounded-full');
    }

    // Color
    // Solid variants use 600/700 shades: white text on the 500 scale fails WCAG AA.
    const colorMap: Record<BadgeColor, string> = {
      'primary': 'bg-blue-600!',
      'danger': 'bg-red-600!',
      'success': 'bg-green-700!',
      'accent': 'bg-purple-600!',
      'warning': 'bg-orange-700!',
      'default': 'bg-slate-100! border-slate-300! text-slate-700! dark:bg-slate-800! dark:border-slate-600! dark:text-slate-200!',
      'transparent': 'bg-transparent! border-slate-300! text-slate-700! dark:border-slate-600! dark:text-slate-200!',
      'slate-light': 'bg-slate-200! border-slate-500! text-slate-800! dark:bg-slate-700/70! dark:border-slate-500! dark:text-slate-200!',
      'primary-light': 'bg-blue-100! border-blue-400! text-blue-800! dark:bg-blue-950/70! dark:border-blue-700! dark:text-blue-200!',
      'danger-light': 'bg-red-100! border-red-400! text-red-800! dark:bg-red-950/70! dark:border-red-700! dark:text-red-200!',
      'success-light': 'bg-green-100! border-green-400! text-green-800! dark:bg-green-950/70! dark:border-green-700! dark:text-green-200!',
      'accent-light': 'bg-purple-100! border-purple-400! text-purple-800! dark:bg-purple-950/70! dark:border-purple-700! dark:text-purple-200!',
      'warning-light': 'bg-orange-100! border-orange-400! text-orange-800! dark:bg-orange-950/70! dark:border-orange-700! dark:text-orange-200!'
};
    const color = this.color();
    if (color) {
      const colorClass = colorMap[color];
      if (colorClass) {
        classes.push(colorClass);
      }
    }

    // Size
    const sizeMap: Record<BadgeSize, string> = {
      'sm': 'h-5! text-xs! px-2!',
      'md': 'h-6! text-sm!',
      'default': 'h-6! text-sm!',
      'lg': 'h-7! text-base! px-4!',
      'xl': 'h-8! text-xl! px-4!'
};
    if (sizeMap[this.size()]) {
      classes.push(sizeMap[this.size()]);
    }

    return cn(classes);
  });
}
