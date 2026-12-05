import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StrokedButtonDirective } from './ply-stroked-button.directive';
import { StrokedButtonColor, StrokedButtonSize } from '../types';

@Component({
  imports: [StrokedButtonDirective],
  template: `<button ply-stroked-button [color]="color()" [size]="size()" [width]="width()" [class]="extraClass()">Action</button>`,
})
class HostComponent {
  readonly color = signal<StrokedButtonColor>('default');
  readonly size = signal<StrokedButtonSize>('default');
  readonly width = signal<string | undefined>(undefined);
  readonly extraClass = signal('');
}

describe('StrokedButtonDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let button: HTMLButtonElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    button = fixture.nativeElement.querySelector('button');
  });

  it('applies primary border color and custom size classes', () => {
    fixture.componentInstance.color.set('primary');
    fixture.componentInstance.size.set('lg');
    fixture.detectChanges();
    expect(button.className).toContain('border-[var(--ply-primary)]');
    expect(button.className).toContain('h-10');
  });

  it('merges consumer extra classes via cn() and applies custom width', () => {
    fixture.componentInstance.extraClass.set('rounded-full shadow-md');
    fixture.componentInstance.width.set('200px');
    fixture.detectChanges();
    expect(button.className).toContain('rounded-full');
    expect(button.className).toContain('shadow-md');
    expect(button.style.width).toBe('200px');
  });
});
