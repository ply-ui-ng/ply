import { ComponentHarness, TestKey } from '@angular/cdk/testing';

/**
 * CDK harness for a `[ply-dropdown-menu-trigger]` button and its overlay menu.
 * Copied with `npx ply-ui-cli add dropdown-menu`.
 *
 * @example
 * const loader = TestbedHarnessEnvironment.loader(fixture);
 * const menu = await loader.getHarness(DropdownMenuHarness);
 * await menu.clickItem('Duplicate');
 */
export class DropdownMenuHarness extends ComponentHarness {
  static hostSelector = '[data-ply-dropdown-trigger]';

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
    if (await this.isOpen()) {
      const menu = await this._docRoot.locatorForOptional('[role="menu"]')();
      if (menu) {
        await menu.sendKeys(TestKey.ESCAPE);
      } else {
        await (await this.host()).sendKeys(TestKey.ESCAPE);
      }
    }
  }

  async getItems(): Promise<string[]> {
    await this.open();
    const items = await this._docRoot.locatorForAll('[role="menu"] [role^="menuitem"]')();
    const out: string[] = [];
    for (const item of items) {
      out.push((await item.text()).trim());
    }
    return out;
  }

  async clickItem(label: string): Promise<void> {
    await this.open();
    const items = await this._docRoot.locatorForAll('[role="menu"] [role^="menuitem"]')();
    for (const item of items) {
      const text = (await item.text()).trim();
      if (text === label || text.includes(label)) {
        await item.click();
        return;
      }
    }
    throw new Error(`DropdownMenuHarness: no menu item matching "${label}"`);
  }
}
