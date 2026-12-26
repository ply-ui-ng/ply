import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChatComponent } from './chat.component';
import { ChatPromptComponent } from './chat-prompt.component';
import { ChatSlashCommand } from '../types';

describe('ChatComponent', () => {
  let component: ChatComponent;
  let fixture: ComponentFixture<ChatComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ChatComponent);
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
});

describe('ChatPromptComponent v2', () => {
  let prompt: ChatPromptComponent;
  let fixture: ComponentFixture<ChatPromptComponent>;

  const COMMANDS: ChatSlashCommand[] = [
    { command: 'fix', label: 'Fix diagnostics', description: 'Resolve TypeScript errors' },
    { command: 'test', label: 'Generate unit tests', description: 'Write Vitest specs' },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatPromptComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ChatPromptComponent);
    prompt = fixture.componentInstance;
    fixture.componentRef.setInput('slashCommands', COMMANDS);
    fixture.componentRef.setInput('models', [
      { id: 'gemini-pro', label: 'Gemini 2.5 Pro' },
      { id: 'claude-sonnet', label: 'Claude Sonnet' },
    ]);
    fixture.detectChanges();
  });

  it('filters slash commands when value starts with / and selects with Enter', () => {
    const selected: ChatSlashCommand[] = [];
    prompt.commandSelect.subscribe((cmd) => selected.push(cmd));

    prompt.onValueChange('/te');
    fixture.detectChanges();
    expect(prompt.showSlashMenu()).toBe(true);
    expect(prompt.filteredCommands().map((c) => c.command)).toEqual(['test']);

    const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    textarea.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();

    expect(selected[0]?.command).toBe('test');
    expect(prompt.value()).toBe('/test ');
  });

  it('updates selectedModel and removes attachment chips', () => {
    prompt.attachments.set([{ name: 'spec.ts', detail: '4 KB' }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('spec.ts');

    prompt.removeAttachment(0);
    fixture.detectChanges();
    expect(prompt.attachments()).toEqual([]);

    const select = fixture.nativeElement.querySelector('select[aria-label="AI model"]') as HTMLSelectElement;
    expect(select).toBeTruthy();
    select.value = 'claude-sonnet';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(prompt.selectedModel()).toBe('claude-sonnet');
  });
});
