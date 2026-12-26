import { ComponentHarness } from '@angular/cdk/testing';

/**
 * CDK harness for {@link TabsComponent}. Copied with `npx ply-ui-cli add tabs`.
 *
 * @example
 * const loader = TestbedHarnessEnvironment.loader(fixture);
 * const tabs = await loader.getHarness(TabsHarness);
 * await tabs.selectTab('Billing');
 * expect(await tabs.getActivePanelText()).toContain('Invoices');
 */
export class TabsHarness extends ComponentHarness {
  static hostSelector = 'ply-tabs';

  private readonly _tabButtons = this.locatorForAll('[role="tab"]');
  private readonly _activePanel = this.locatorForOptional('[role="tabpanel"]');

  async getTabLabels(): Promise<string[]> {
    const tabs = await this._tabButtons();
    const labels: string[] = [];
    for (const tab of tabs) {
      labels.push((await tab.text()).trim());
    }
    return labels;
  }

  async getSelectedTabLabel(): Promise<string | null> {
    const tabs = await this._tabButtons();
    for (const tab of tabs) {
      if ((await tab.getAttribute('aria-selected')) === 'true') {
        return (await tab.text()).trim();
      }
    }
    return null;
  }

  async selectTab(labelOrIndex: string | number): Promise<void> {
    const tabs = await this._tabButtons();
    if (typeof labelOrIndex === 'number') {
      const target = tabs[labelOrIndex];
      if (!target) {
        throw new Error(`TabsHarness: no tab at index ${labelOrIndex}`);
      }
      await target.click();
      return;
    }

    for (const tab of tabs) {
      const text = (await tab.text()).trim();
      if (text === labelOrIndex || text.includes(labelOrIndex)) {
        await tab.click();
        return;
      }
    }
    throw new Error(`TabsHarness: no tab labelled "${labelOrIndex}"`);
  }

  async getActivePanelText(): Promise<string> {
    const panel = await this._activePanel();
    return panel ? (await panel.text()).trim() : '';
  }
}
