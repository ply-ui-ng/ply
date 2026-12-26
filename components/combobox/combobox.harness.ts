import { ComponentHarness, TestKey } from '@angular/cdk/testing';

/**
 * CDK harness for {@link ComboboxComponent}. Copied with `npx ply-ui-cli add combobox`.
 *
 * @example
 * const loader = TestbedHarnessEnvironment.loader(fixture);
 * const combo = await loader.getHarness(ComboboxHarness);
 * await combo.setQuery('Ang');
 * await combo.selectOption('Angular');
 */
export class ComboboxHarness extends ComponentHarness {
  static hostSelector = 'ply-combobox';

  private readonly _input = this.locatorFor('input[role="combobox"]');
  private readonly _clearBtn = this.locatorForOptional('button[aria-label^="Clear"]');
  private readonly _docRoot = this.documentRootLocatorFactory();

  async isOpen(): Promise<boolean> {
    return (await (await this._input()).getAttribute('aria-expanded')) === 'true';
  }

  async open(): Promise<void> {
    if (!(await this.isOpen())) {
      await (await this._input()).focus();
    }
  }

  async close(): Promise<void> {
    if (await this.isOpen()) {
      await (await this._input()).sendKeys(TestKey.ESCAPE);
    }
  }

  async getValue(): Promise<string> {
    return (await (await this._input()).getProperty<string>('value')) ?? '';
  }

  async setQuery(query: string): Promise<void> {
    const input = await this._input();
    await input.focus();
    await input.clear();
    if (query) {
      await input.sendKeys(query);
    }
  }

  async getOptions(): Promise<string[]> {
    await this.open();
    const items = await this._docRoot.locatorForAll('[data-ply-combobox-panel] [role="option"]')();
    const out: string[] = [];
    for (const item of items) {
      out.push((await item.text()).trim());
    }
    return out;
  }

  async selectOption(label: string): Promise<void> {
    await this.open();
    const items = await this._docRoot.locatorForAll('[data-ply-combobox-panel] [role="option"]')();
    for (const item of items) {
      const text = (await item.text()).trim();
      if (text === label || text.includes(label)) {
        await item.click();
        return;
      }
    }
    throw new Error(`ComboboxHarness: no option matching "${label}"`);
  }

  async clear(): Promise<void> {
    const btn = await this._clearBtn();
    if (!btn) {
      throw new Error('ComboboxHarness: clear button is not visible');
    }
    await btn.click();
  }
}
