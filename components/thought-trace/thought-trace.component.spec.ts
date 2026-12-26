import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ThoughtTraceComponent } from './thought-trace.component';

describe('ThoughtTraceComponent', () => {
  let fixture: ComponentFixture<ThoughtTraceComponent>;
  let component: ThoughtTraceComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ThoughtTraceComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ThoughtTraceComponent);
    component = fixture.componentInstance;
  });

  it('auto-expands while streaming and auto-collapses when status reaches done', () => {
    fixture.componentRef.setInput('status', 'streaming');
    fixture.componentRef.setInput('steps', [
      { id: '1', title: 'Inspecting workspace config', status: 'done' },
      { id: '2', title: 'Generating Tailwind v4 tokens', status: 'running' },
    ]);
    fixture.detectChanges();

    expect(component.expanded()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Thinking…');
    expect(fixture.nativeElement.textContent).toContain('Generating Tailwind v4 tokens');

    fixture.componentRef.setInput('durationSeconds', 3);
    fixture.componentRef.setInput('status', 'done');
    fixture.detectChanges();

    expect(component.expanded()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Thought for 3s');
  });

  it('toggles open and closed on button click', () => {
    fixture.componentRef.setInput('status', 'done');
    fixture.componentRef.setInput('durationSeconds', 5);
    fixture.detectChanges();

    const btn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    btn.click();
    fixture.detectChanges();
    expect(btn.getAttribute('aria-expanded')).toBe('true');
  });
});
