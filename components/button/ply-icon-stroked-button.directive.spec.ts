import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IconStrokedButtonDirective } from './ply-icon-stroked-button.directive';
import { IconStrokedButtonColor, IconStrokedButtonSize } from '../types';

@Component({
  imports: [IconStrokedButtonDirective],
  template: `<button type="button" ply-stroked-icon-button [color]="color()" [size]="size()" [class]="extraClass()" aria-label="Edit">E</button>`,
})
class HostComponent {
  readonly color = signal<IconStrokedButtonColor>('default');
  readonly size = signal<IconStrokedButtonSize>('default');
  readonly extraClass = signal('');
}

describe('IconStrokedButtonDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let button: HTMLButtonElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    button = fixture.nativeElement.querySelector('button');
  });

  it('applies stroked border classes and merges extra classes', () => {
    fixture.componentInstance.color.set('danger');
    fixture.componentInstance.extraClass.set('rounded-full');
    fixture.detectChanges();
    expect(button.className).toContain('border-[var(--ply-destructive)]');
    expect(button.className).toContain('rounded-full');
  });
});
