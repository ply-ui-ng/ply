import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { DropdownMenuComponent } from './dropdown-menu.component';
import { DropdownMenuItemComponent } from './dropdown-menu-item/dropdown-menu-item.component';
import { DropdownMenuDirective } from '../dropdown/dropdown.directive';
import { DropdownMenuHarness } from './dropdown-menu.harness';

@Component({
  standalone: true,
  imports: [DropdownMenuComponent, DropdownMenuItemComponent, DropdownMenuDirective],
  template: `
    <button type="button" [ply-dropdown-menu-trigger]="menu">Actions</button>
    <ply-dropdown-menu #menu>
      <ply-dropdown-menu-item (click)="chosen.set('Duplicate')">Duplicate</ply-dropdown-menu-item>
      <ply-dropdown-menu-item (click)="chosen.set('Archive')">Archive</ply-dropdown-menu-item>
    </ply-dropdown-menu>
  `,
})
class DropdownHarnessHostComponent {
  readonly chosen = signal('');
}

describe('DropdownMenuHarness', () => {
  let fixture: ComponentFixture<DropdownHarnessHostComponent>;
  let host: DropdownHarnessHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DropdownHarnessHostComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(DropdownHarnessHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('opens, lists menu items, and clicks an item', async () => {
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const harness = await loader.getHarness(DropdownMenuHarness);

    expect(await harness.isOpen()).toBe(false);
    expect(await harness.getItems()).toEqual(['Duplicate', 'Archive']);
    expect(await harness.isOpen()).toBe(true);

    await harness.clickItem('Duplicate');
    expect(host.chosen()).toBe('Duplicate');
  });

  it('closes on Escape', async () => {
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const harness = await loader.getHarness(DropdownMenuHarness);
    await harness.open();
    expect(await harness.isOpen()).toBe(true);
    await harness.close();
    expect(await harness.isOpen()).toBe(false);
  });
});
