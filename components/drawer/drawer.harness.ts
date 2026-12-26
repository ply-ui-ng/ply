import { ComponentHarness, TestKey } from '@angular/cdk/testing';

/**
 * CDK harness for a `[ply-drawer]` trigger and its slide-over overlay dialog.
 * Copied with `npx ply-ui-cli add drawer`.
 *
 * @example
 * const loader = TestbedHarnessEnvironment.loader(fixture);
 * const drawer = await loader.getHarness(DrawerHarness);
 * await drawer.open();
 * expect(await drawer.getDrawerText()).toContain('Filters');
 * await drawer.close();
 */
export class DrawerHarness extends ComponentHarness {
  static hostSelector = '[data-ply-drawer-trigger]';

  private readonly _docRoot = this.documentRootLocatorFactory();

  async isOpen(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-expanded')) === 'true';
  }

  async open(): Promise<void> {
    if (!(await this.isOpen())) {
      await (await this.host()).click();
    }
  }

  async close(): Promise<void> {
    if (!(await this.isOpen())) return;
    const closeBtn = await this._docRoot.locatorForOptional(
      '[role="dialog"] button[aria-label*="Close"], [role="dialog"] button[aria-label*="close"]',
    )();
    if (closeBtn) {
      await closeBtn.click();
      return;
    }
    await (await this.host()).sendKeys(TestKey.ESCAPE);
  }

  async getDrawerText(): Promise<string> {
    const dialog = await this._docRoot.locatorForOptional('[role="dialog"]')();
    return dialog ? (await dialog.text()).trim() : '';
  }
}
