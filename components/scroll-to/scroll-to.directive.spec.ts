import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ScrollToDirective } from './scroll-to.directive';

@Component({
  imports: [ScrollToDirective],
  template: `
    <button type="button" [plyScrollTo]="'#target-section'">Jump</button>
    <section id="target-section">Target</section>
  `,
})
class HostComponent {}

describe('ScrollToDirective', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('smoothly scrolls the matching target element into view on click', () => {
    const target = fixture.nativeElement.querySelector('#target-section') as HTMLElement;
    const scrollSpy = vi.fn();
    target.scrollIntoView = scrollSpy;

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    button.click();

    expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });
});
