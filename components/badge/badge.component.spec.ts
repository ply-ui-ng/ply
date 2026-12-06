import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BadgeComponent } from './badge.component';

describe('BadgeComponent', () => {
  let component: BadgeComponent;
  let fixture: ComponentFixture<BadgeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BadgeComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(BadgeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture?.destroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render content', () => {
    expect(fixture.nativeElement).toBeTruthy();
  });

  it('uses --ply-radius for rounded, rounded-md for rectangular, and rounded-full for pill/circle', () => {
    const span = () => fixture.nativeElement.querySelector('span') as HTMLElement;
    expect(span().className).toContain('rounded-full');

    fixture.componentRef.setInput('shape', 'rounded');
    fixture.detectChanges();
    expect(span().className).toContain('rounded-[var(--ply-radius)]');

    fixture.componentRef.setInput('shape', 'rectangular');
    fixture.detectChanges();
    expect(span().className).toContain('rounded-md');
  });

  it('pairs dark-mode classes on light and neutral color variants', () => {
    fixture.componentRef.setInput('color', 'primary-light');
    fixture.detectChanges();
    const span = fixture.nativeElement.querySelector('span') as HTMLElement;
    expect(span.className).toContain('dark:bg-blue-950/70!');
    expect(span.className).toContain('dark:text-blue-200!');

    fixture.componentRef.setInput('color', 'transparent');
    fixture.detectChanges();
    expect(span.className).toContain('dark:text-slate-200!');
  });

  it('merges consumer classes onto the host via cn()', () => {
    fixture.componentRef.setInput('class', 'mt-2 shrink-0');
    fixture.detectChanges();
    expect(fixture.nativeElement.className).toContain('inline-flex');
    expect(fixture.nativeElement.className).toContain('mt-2');
    expect(fixture.nativeElement.className).toContain('shrink-0');
  });
});
