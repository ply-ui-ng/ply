import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { DrawerComponent } from './drawer.component';
import { DrawerDirective } from './drawer.directive';
import { DrawerHarness } from './drawer.harness';

@Component({
  standalone: true,
  imports: [DrawerComponent, DrawerDirective],
  template: `
    <button type="button" [ply-drawer]="panel">Open drawer</button>
    <ply-drawer #panel drawerLabel="Filters">
      <p>Filter options</p>
    </ply-drawer>
  `,
})
class DrawerHarnessHostComponent {}

describe('DrawerHarness', () => {
  let fixture: ComponentFixture<DrawerHarnessHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DrawerHarnessHostComponent],
      providers: [provideNoopAnimations()],
    }).compileComponents();
    fixture = TestBed.createComponent(DrawerHarnessHostComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('opens the drawer, reads dialog text, and closes it', async () => {
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const harness = await loader.getHarness(DrawerHarness);

    expect(await harness.isOpen()).toBe(false);
    await harness.open();
    expect(await harness.isOpen()).toBe(true);
    expect(await harness.getDrawerText()).toContain('Filter options');

    await harness.close();
    expect(await harness.isOpen()).toBe(false);
  });
});
