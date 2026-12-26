import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { form, FormField } from '@angular/forms/signals';
import { ComboboxComponent } from './combobox.component';
import { ComboboxHarness } from './combobox.harness';
import { ComboboxOption } from '../types';

const OPTIONS: ComboboxOption[] = [
  { value: 'angular', label: 'Angular' },
  { value: 'tailwind', label: 'Tailwind CSS' },
  { value: 'signals', label: 'Signals' },
];

@Component({
  standalone: true,
  imports: [ComboboxComponent, FormField],
  template: `
    <ply-combobox
      label="Framework"
      [options]="options"
      [formField]="profileForm.framework">
    </ply-combobox>
  `,
})
class ComboboxHarnessHostComponent {
  readonly options = OPTIONS;
  readonly model = signal({ framework: null as string | null });
  readonly profileForm = form(this.model);
}

describe('ComboboxHarness', () => {
  let fixture: ComponentFixture<ComboboxHarnessHostComponent>;
  let host: ComboboxHarnessHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ComboboxHarnessHostComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ComboboxHarnessHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('opens, filters, selects an option, and syncs via Signal Forms [formField]', async () => {
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const harness = await loader.getHarness(ComboboxHarness);

    expect(await harness.isOpen()).toBe(false);
    await harness.open();
    expect(await harness.isOpen()).toBe(true);
    expect(await harness.getOptions()).toEqual(['Angular', 'Tailwind CSS', 'Signals']);

    await harness.setQuery('Tail');
    expect(await harness.getOptions()).toEqual(['Tailwind CSS']);

    await harness.selectOption('Tailwind CSS');
    expect(host.model().framework).toBe('tailwind');
    expect(await harness.getValue()).toBe('Tailwind CSS');

    await harness.clear();
    expect(host.model().framework).toBeNull();
  });

  it('closes on Escape', async () => {
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const harness = await loader.getHarness(ComboboxHarness);
    await harness.open();
    expect(await harness.isOpen()).toBe(true);
    await harness.close();
    expect(await harness.isOpen()).toBe(false);
  });
});
