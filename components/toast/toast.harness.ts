import { ComponentHarness } from '@angular/cdk/testing';

/**
 * CDK harness for stacked toasts (`ply-toast`). Copied with `npx ply-ui-cli add toast`.
 * Load from the document root because `ToastService` mounts `ply-toast` in a CDK Overlay:
 *
 * @example
 * toastService.success('Saved changes');
 * const rootLoader = TestbedHarnessEnvironment.documentRootLoader(fixture);
 * const toasts = await rootLoader.getHarness(ToastHarness);
 * expect(await toasts.getMessages()).toEqual(['Saved changes']);
 */
export class ToastHarness extends ComponentHarness {
  static hostSelector = '[aria-live="polite"][aria-relevant="additions removals"], ply-toast-container';

  private readonly _items = this.locatorForAll('[data-toast-id]');
  private readonly _messages = this.locatorForAll('[data-toast-id] span.flex-1');
  private readonly _dismissButtons = this.locatorForAll(
    '[data-toast-id] button[aria-label^="Dismiss notification"]',
  );

  async getToastCount(): Promise<number> {
    return (await this._items()).length;
  }

  async getMessages(): Promise<string[]> {
    const spans = await this._messages();
    const out: string[] = [];
    for (const span of spans) {
      out.push((await span.text()).trim());
    }
    return out;
  }

  async dismiss(index = 0): Promise<void> {
    const btns = await this._dismissButtons();
    const target = btns[index];
    if (!target) {
      throw new Error(`ToastHarness: no toast dismiss button at index ${index}`);
    }
    await target.click();
  }
}
