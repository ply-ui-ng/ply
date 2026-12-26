import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TabsComponent } from './tabs.component';
import { TabComponent } from './tab/tab.component';
import { TabBodyComponent } from './tab-body/tab-body.component';
import { TabsHarness } from './tabs.harness';

@Component({
  standalone: true,
  imports: [TabsComponent, TabComponent, TabBodyComponent],
  template: `
    <ply-tabs [defaultTab]="0">
      <ply-tab label="Overview"><ply-tab-body>Overview content</ply-tab-body></ply-tab>
      <ply-tab label="Billing"><ply-tab-body>Invoices and cards</ply-tab-body></ply-tab>
    </ply-tabs>
  `,
})
class TabsHarnessHostComponent {}

describe('TabsHarness', () => {
  let fixture: ComponentFixture<TabsHarnessHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TabsHarnessHostComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(TabsHarnessHostComponent);
    fixture.detectChanges();
  });

  it('lists tabs, switches selection by label and index, and reads panel text', async () => {
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const harness = await loader.getHarness(TabsHarness);

    expect(await harness.getTabLabels()).toEqual(['Overview', 'Billing']);
    expect(await harness.getSelectedTabLabel()).toBe('Overview');
    expect(await harness.getActivePanelText()).toContain('Overview content');

    await harness.selectTab('Billing');
    expect(await harness.getSelectedTabLabel()).toBe('Billing');
    expect(await harness.getActivePanelText()).toContain('Invoices and cards');

    await harness.selectTab(0);
    expect(await harness.getSelectedTabLabel()).toBe('Overview');
  });
});
