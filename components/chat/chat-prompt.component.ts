import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatAttachment, ChatModelOption, ChatSlashCommand } from '../types';
import { cn } from '../tw-merge/tw-merge';
import { IconComponent } from '../icon/icon.component';
import { IconButtonDirective } from '../button/ply-icon-button.directive';
import { BASE_UI_I18N } from '../i18n/i18n';

const PROMPT_MAX_ROWS = 10;

/**
 * Composer for {@link ChatComponent}: starts as a single-line input and auto-expands
 * up to 10 rows as the user types, with send/stop controls, optional `/` slash-command
 * popover, attachment chips, and model selector pill.
 *
 * @example
 * <ply-chat-prompt
 *   [(value)]="prompt"
 *   [streaming]="busy"
 *   [models]="models"
 *   [(selectedModel)]="activeModel"
 *   [slashCommands]="commands"
 *   (send)="onSend($event)"
 *   (stop)="abort()">
 * </ply-chat-prompt>
 */
@Component({
  selector: 'ply-chat-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, IconComponent, IconButtonDirective],
  templateUrl: './chat-prompt.component.html',
  host: { '[class]': 'hostCls()' },
})
export class ChatPromptComponent {
  private static nextId = 0;

  protected readonly i18n = inject(BASE_UI_I18N);
  protected readonly listboxId = `ply-chat-slash-${++ChatPromptComponent.nextId}`;

  /** Additional host classes. */
  readonly extraClass = input('', { alias: 'class' });

  /** Placeholder for the composer. */
  readonly placeholder = input('Type a message…');

  /** When true, Enter sends Stop instead of Send. */
  readonly streaming = input(false, { transform: booleanAttribute });

  /** Disables the composer. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Two-way bindable prompt value (aliased as `draft` for backward compatibility). */
  readonly value = model('');

  /** Alias for `value` preserved for v1 consumers. */
  readonly draft = this.value;

  /** Optional model picker choices shown in the composer footer bar. */
  readonly models = input<ChatModelOption[]>([]);

  /** Active model id when `models` are provided. Two-way bindable. */
  readonly selectedModel = model('');

  /** Optional `/` slash-command suggestions shown when the prompt begins with `/`. */
  readonly slashCommands = input<ChatSlashCommand[]>([]);

  /** Attached file chips displayed above the input. Two-way bindable. */
  readonly attachments = model<ChatAttachment[]>([]);

  /** Shows an attach (`+`) button in the composer footer. */
  readonly allowAttachments = input(false, { transform: booleanAttribute });

  /** Emits the trimmed message when the user sends. */
  readonly send = output<string>();

  /** Emits when the user stops a streaming response. */
  readonly stop = output<void>();

  /** Emits when a slash command is chosen from the `/` menu. */
  readonly commandSelect = output<ChatSlashCommand>();

  /** Emits when the optional attach (`+`) button is clicked. */
  readonly attachClick = output<void>();

  readonly composer = viewChild<ElementRef<HTMLTextAreaElement>>('composer');
  readonly slashDismissedForValue = signal<string | null>(null);
  readonly activeCommandIndex = signal(0);

  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly hostCls = computed(() => cn('relative block w-full', this.extraClass()));

  readonly canSend = computed(
    () =>
      (this.value().trim().length > 0 || this.attachments().length > 0) &&
      !this.disabled() &&
      !this.streaming(),
  );

  readonly hasFooterBar = computed(
    () => this.models().length > 0 || this.allowAttachments(),
  );

  readonly filteredCommands = computed(() => {
    const cmds = this.slashCommands();
    if (!cmds.length || this.disabled()) return [];
    const text = this.value();
    if (this.slashDismissedForValue() === text) return [];
    const match = text.match(/^\/([a-zA-Z0-9_-]*)$/);
    if (!match) return [];
    const query = match[1].toLowerCase();
    return cmds.filter(
      (c) =>
        c.command.toLowerCase().startsWith(query) ||
        c.label.toLowerCase().includes(query),
    );
  });

  readonly showSlashMenu = computed(() => this.filteredCommands().length > 0);

  constructor() {
    afterRenderEffect(() => {
      this.value();
      this.composer();
      this.resizeComposer();
    });
  }

  onValueChange(next: string): void {
    if (this.slashDismissedForValue() !== null && next !== this.slashDismissedForValue()) {
      this.slashDismissedForValue.set(null);
    }
    this.activeCommandIndex.set(0);
    this.value.set(next);
  }

  onKeydown(event: KeyboardEvent): void {
    if (this.showSlashMenu()) {
      const cmds = this.filteredCommands();
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        this.activeCommandIndex.update((i) => (i + 1) % cmds.length);
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        this.activeCommandIndex.update((i) => (i - 1 + cmds.length) % cmds.length);
        return;
      }
      if (event.key === 'Tab' || (event.key === 'Enter' && !event.shiftKey)) {
        event.preventDefault();
        const picked = cmds[Math.min(this.activeCommandIndex(), cmds.length - 1)];
        if (picked) this.applySlashCommand(picked);
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        this.slashDismissedForValue.set(this.value());
        return;
      }
    }

    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.submit();
    }
  }

  applySlashCommand(cmd: ChatSlashCommand): void {
    const token = `/${cmd.command.replace(/^\/+/, '')} `;
    this.value.set(token);
    this.slashDismissedForValue.set(null);
    this.activeCommandIndex.set(0);
    this.commandSelect.emit(cmd);
    if (this.isBrowser) {
      queueMicrotask(() => {
        const el = this.composer()?.nativeElement;
        if (el) {
          el.focus();
          el.setSelectionRange(token.length, token.length);
        }
      });
    }
  }

  removeAttachment(index: number): void {
    this.attachments.update((items) => items.filter((_, i) => i !== index));
  }

  onModelSelect(event: Event): void {
    const next = (event.target as HTMLSelectElement).value;
    this.selectedModel.set(next);
  }

  submit(): void {
    if (this.streaming()) {
      this.stop.emit();
      return;
    }
    const text = this.value().trim();
    if ((!text && this.attachments().length === 0) || this.disabled()) return;
    this.send.emit(text);
    this.value.set('');
  }

  protected resizeComposer(): void {
    if (!this.isBrowser) return;
    const el = this.composer()?.nativeElement;
    if (!el) return;

    const styles = getComputedStyle(el);
    const lineHeight = Number.parseFloat(styles.lineHeight) || 20;
    const padding =
      (Number.parseFloat(styles.paddingTop) || 0) + (Number.parseFloat(styles.paddingBottom) || 0);
    const singleRow = Math.ceil(lineHeight + padding);
    const maxHeight = Math.ceil(lineHeight * PROMPT_MAX_ROWS + padding);

    if (!el.value) {
      el.style.height = `${singleRow}px`;
      el.style.overflowY = 'hidden';
      return;
    }

    el.style.height = '0px';
    const nextHeight = Math.max(singleRow, Math.min(el.scrollHeight, maxHeight));
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }
}
