import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SortableComponent } from './sortable.component';

describe('SortableComponent', () => {
  let fixture: ComponentFixture<SortableComponent<string>>;
  let component: SortableComponent<string>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SortableComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SortableComponent<string>);
    component = fixture.componentInstance;
    component.items.set(['Design', 'Build', 'Ship']);
    fixture.detectChanges();
  });

  it('reorders items with Alt+ArrowDown and emits reordered', () => {
    const events: { previousIndex: number; currentIndex: number; items: string[] }[] = [];
    component.reordered.subscribe((e) => events.push(e));

    const firstRow = fixture.nativeElement.querySelector('[data-ply-sortable-row]') as HTMLElement;
    firstRow.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true }),
    );
    fixture.detectChanges();

    expect(component.items()).toEqual(['Build', 'Design', 'Ship']);
    expect(events[0]).toEqual({
      previousIndex: 0,
      currentIndex: 1,
      items: ['Build', 'Design', 'Ship'],
    });
  });

  it('supports Space keyboard grab, ArrowDown move, and Escape cancel', () => {
    const rows = () =>
      fixture.nativeElement.querySelectorAll('[data-ply-sortable-row]') as NodeListOf<HTMLElement>;

    rows()[0].dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    fixture.detectChanges();
    expect(component.grabbedIndex()).toBe(0);

    rows()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    fixture.detectChanges();
    expect(component.items()).toEqual(['Build', 'Design', 'Ship']);
    expect(component.grabbedIndex()).toBe(1);

    rows()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(component.grabbedIndex()).toBeNull();
    expect(component.items()).toEqual(['Design', 'Build', 'Ship']);
  });
});
