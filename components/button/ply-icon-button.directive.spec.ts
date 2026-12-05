import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IconButtonDirective } from './ply-icon-button.directive';
import { IconButtonColor, IconButtonSize } from '../types';

@Component({
  imports: [IconButtonDirective],
  template: `<button type="button" ply-icon-button [color]="color()" [size]="size()" [class]="extraClass()" aria-label="Menu">M</button>`,
})
class HostComponent {
  readonly color = signal<IconButtonColor>('default');
  readonly size = signal<IconButtonSize>('default');
  readonly extraClass = signal('');
}

describe('IconButtonDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let button: HTMLButtonElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    button = fixture.nativeElement.querySelector('button');
  });

  it('maps md to h-8 and default to h-9', () => {
    expect(button.className).toContain('h-9');
    fixture.componentInstance.size.set('md');
    fixture.detectChanges();
    expect(button.className).toContain('h-8');
  });

  it('merges custom classes via cn()', () => {
    fixture.componentInstance.color.set('primary');
    fixture.componentInstance.extraClass.set('rounded-full');
    fixture.detectChanges();
    expect(button.className).toContain('bg-[var(--ply-primary)]');
    expect(button.className).toContain('rounded-full');
  });
});
