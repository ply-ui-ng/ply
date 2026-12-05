import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RippleDirective } from './ripple.directive';

@Component({
  imports: [RippleDirective],
  template: `<button type="button" ply-ripple [rippleDisabled]="disabled()">Tap</button>`,
})
class HostComponent {
  readonly disabled = signal(false);
}

describe('RippleDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let button: HTMLButtonElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    button = fixture.nativeElement.querySelector('button');
  });

  it('creates an ink span on pointerdown and cleans it up on destroy', () => {
    button.dispatchEvent(new MouseEvent('pointerdown', { clientX: 10, clientY: 10, bubbles: true }));
    expect(button.querySelector('span')).toBeTruthy();
    fixture.destroy();
    expect(button.querySelector('span')).toBeNull();
  });

  it('does not create an ink span when rippleDisabled is true', () => {
    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    button.dispatchEvent(new MouseEvent('pointerdown', { clientX: 10, clientY: 10, bubbles: true }));
    expect(button.querySelector('span')).toBeNull();
  });
});
