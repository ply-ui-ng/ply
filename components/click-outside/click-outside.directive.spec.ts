import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ClickOutsideDirective } from './click-outside.directive';

@Component({
  imports: [ClickOutsideDirective],
  template: `
    <div id="inside" (plyClickOutside)="onOutside($event)">
      <span id="child">Inside</span>
    </div>
    <button id="outside" type="button">Outside</button>
  `,
})
class HostComponent {
  hits = 0;
  onOutside(_e: MouseEvent) {
    this.hits++;
  }
}

describe('ClickOutsideDirective', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('does not emit when clicking inside or on a descendant', () => {
    (fixture.nativeElement.querySelector('#inside') as HTMLElement).click();
    (fixture.nativeElement.querySelector('#child') as HTMLElement).click();
    expect(fixture.componentInstance.hits).toBe(0);
  });

  it('emits when clicking outside the host element', () => {
    (fixture.nativeElement.querySelector('#outside') as HTMLElement).click();
    expect(fixture.componentInstance.hits).toBe(1);
  });
});
