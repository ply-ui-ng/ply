import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BaseTextareaDirective } from './ply-textarea.directive';

@Component({
  imports: [BaseTextareaDirective],
  template: `<textarea ply-textarea [class]="extraClass()"></textarea>`,
})
class HostComponent {
  readonly extraClass = signal('');
}

describe('BaseTextareaDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let textarea: HTMLTextAreaElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    textarea = fixture.nativeElement.querySelector('textarea');
  });

  it('applies base textarea utility classes', () => {
    expect(textarea.className).toContain('w-full');
    expect(textarea.className).toContain('min-h-14');
  });

  it('merges consumer classes via cn()', () => {
    fixture.componentInstance.extraClass.set('min-h-32 font-mono');
    fixture.detectChanges();
    expect(textarea.className).toContain('min-h-32');
    expect(textarea.className).not.toContain('min-h-14');
    expect(textarea.className).toContain('font-mono');
  });
});
