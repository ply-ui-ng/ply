import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ToastService } from './toast.service';
import { ToastHarness } from './toast.harness';

@Component({
  standalone: true,
  template: `<div>Toast host</div>`,
})
class ToastHarnessHostComponent {}

describe('ToastHarness', () => {
  let fixture: ComponentFixture<ToastHarnessHostComponent>;
  let toastService: ToastService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToastHarnessHostComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ToastHarnessHostComponent);
    toastService = TestBed.inject(ToastService);
    fixture.detectChanges();
  });

  afterEach(() => {
    toastService.clearAll();
  });

  it('reads toast messages and dismisses a toast', async () => {
    toastService.success('Saved changes', { duration: 0 });
    fixture.detectChanges();

    const rootLoader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const harness = await rootLoader.getHarness(ToastHarness);

    expect(await harness.getToastCount()).toBe(1);
    expect(await harness.getMessages()).toEqual(['Saved changes']);

    await harness.dismiss(0);
    await new Promise((resolve) => setTimeout(resolve, 350));
    fixture.detectChanges();
    expect(await harness.getToastCount()).toBe(0);
  });
});
