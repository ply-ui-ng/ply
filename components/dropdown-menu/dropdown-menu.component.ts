import {
  Component,
  TemplateRef,
  viewChild,
  input,
  output,
  computed,
  ChangeDetectionStrategy,
  ElementRef,
  inject,
  PLATFORM_ID,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { DropdownPanel } from './dropdown-panel';
import { isInlineBackwardKey, isInlineForwardKey } from '../direction/direction';
import { injectElementDirection } from '../direction/inject-direction';
import { focusMenuItem, focusMenuItemEdge, focusMenuItemTypeahead } from '../a11y-keyboard/a11y-keyboard';
import { injectTimers } from '../safe-timer/safe-timer';
import { DropdownMenuStack } from '../dropdown-menu-stack/dropdown-menu-stack.service';

let dropdownMenuIdCounter = 0;

/**
 * The container component for a dropdown menu.
 * Designed to be passed into a `[ply-dropdown-menu-trigger]` directive.
 *
 * @example
 * <ply-dropdown-menu #myMenu size="200px">
 *   <ply-dropdown-menu-item>Option 1</ply-dropdown-menu-item>
 * </ply-dropdown-menu>
 * <button [ply-dropdown-menu-trigger]="myMenu">Open Menu</button>
 */
@Component({
  selector: 'ply-dropdown-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  templateUrl: './dropdown-menu.component.html',
})
export class DropdownMenuComponent<T> implements DropdownPanel<T> {
  /** Timers cancelled automatically on destroy — see utils/safe-timer. */
  private readonly timers = injectTimers();
  private readonly isSsrSafeBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly writingDirection = injectElementDirection();
  private readonly menuStack = inject(DropdownMenuStack);

  /** Optional custom width size for the dropdown container. */
  readonly size = input<string>();

  readonly templateRef = viewChild.required(TemplateRef);
  readonly menuRoot = viewChild<ElementRef<HTMLElement>>('menuRoot');

  /** Event emitted when the menu has fully closed. */
  readonly closed = output<void>();

  /** Stable id referenced by the trigger's aria-controls. */
  readonly menuId = `ply-dropdown-menu-${dropdownMenuIdCounter++}`;

  readonly menuClasses = computed(
    () =>
      'bg-white dark:bg-slate-800 rounded-[var(--ply-radius)] shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden min-w-40 outline-none',
  );

  /** Focus the first menu item after the overlay opens. */
  focusFirstItem(): void {
    this.timers.setTimeout(() => {
      const root = this.menuRoot()?.nativeElement;
      if (!root) return;
      root.focus();
      focusMenuItemEdge(root, 'first');
    });
  }

  onMenuKeydown(event: KeyboardEvent): void {
    if (!this.isSsrSafeBrowser) return;
    const root = this.menuRoot()?.nativeElement;
    if (!root) return;

    const active = document.activeElement as HTMLElement | null;

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        focusMenuItem(root, active, 1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        focusMenuItem(root, active, -1);
        break;
      case 'Home':
        event.preventDefault();
        focusMenuItemEdge(root, 'first');
        break;
      case 'End':
        event.preventDefault();
        focusMenuItemEdge(root, 'last');
        break;
      case 'Escape':
        event.preventDefault();
        this.closed.emit();
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.activateHighlighted(root, active);
        break;
      case 'ArrowRight':
      case 'ArrowLeft': {
        const dir = this.writingDirection();
        if (isInlineForwardKey(event.key, dir)) {
          const trigger = active?.closest('[role^="menuitem"]') as HTMLElement | null;
          if (trigger?.getAttribute('aria-haspopup') === 'menu') {
            event.preventDefault();
            trigger.click();
          }
        } else if (isInlineBackwardKey(event.key, dir) && this.menuStack.size > 1) {
          event.preventDefault();
          this.closed.emit();
        }
        break;
      }
      case 'Tab':
        this.menuStack.closeAll(true);
        break;
      default:
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          if (focusMenuItemTypeahead(root, event.key, active)) {
            event.preventDefault();
          }
        }
        break;
    }
  }

  /**
   * Hovering a leaf item closes sibling submenus. Submenu triggers open on
   * `pointerenter` via {@link DropdownMenuDirective}.
   *
   * @example
   * // Bound on the menu root `(pointerover)`
   */
  onMenuPointerOver(event: PointerEvent): void {
    const root = this.menuRoot()?.nativeElement;
    if (!root) return;
    const item = this.closestMenuItem(event.target);
    if (!item || !root.contains(item)) return;
    if (item.getAttribute('aria-haspopup') === 'menu') return;
    this.menuStack.closeNonAncestors(item);
  }

  /**
   * Leaf item clicks dismiss the whole cascade. Submenu triggers
   * (`aria-haspopup="menu"`) and selectable / `stayOpen` items keep the parent open.
   * Bubble phase runs after the item's own click handler, including `routerLink`.
   *
   * @example
   * // Bound on the menu root `(click)`
   */
  onMenuClick(event: Event): void {
    const item = this.closestMenuItem(event.target);
    if (!item) return;

    if (item.getAttribute('aria-haspopup') === 'menu') return;
    if (this.keepsMenuOpen(item)) return;

    this.menuStack.closeAll(true);
  }

  /** Enter/Space runs the focused item, or the hovered one when focus is still on the menu. */
  private activateHighlighted(root: HTMLElement, active: HTMLElement | null): void {
    const focused = active?.closest('[role^="menuitem"]');
    const item =
      focused instanceof HTMLElement && root.contains(focused)
        ? focused
        : root.querySelector<HTMLElement>('[role^="menuitem"]:hover');
    if (!item || item.hasAttribute('disabled') || item.getAttribute('aria-disabled') === 'true') return;
    item.click();
    if (item.getAttribute('aria-haspopup') === 'menu' || this.keepsMenuOpen(item)) return;
    this.menuStack.closeAll(true);
  }

  private closestMenuItem(target: EventTarget | null): HTMLElement | null {
    return (target as HTMLElement | null)?.closest('[role^="menuitem"]') ?? null;
  }

  private keepsMenuOpen(item: HTMLElement): boolean {
    const role = item.getAttribute('role');
    return (
      item.hasAttribute('data-stay-open') ||
      role === 'menuitemcheckbox' ||
      role === 'menuitemradio'
    );
  }
}
