/**
 * Curated multi-component blueprints for AI coding agents.
 * Pure TypeScript (zero Node I/O) so hosted Cloudflare Workers MCP and local
 * stdio MCP serve identical blueprints and anti-footgun rules.
 */
import { CLI_NPX } from './brand';

export interface PlyRecipe {
  slug: string;
  title: string;
  tier: 'free' | 'pro';
  summary: string;
  components: string[];
  installCommand: string;
  rules: string[];
  typescriptExample: string;
  templateExample: string;
}

function makeInstall(names: string[]): string {
  return `${CLI_NPX} add ${names.join(' ')}`;
}

export const PLY_RECIPES: readonly PlyRecipe[] = [
  {
    slug: 'ops-data-table',
    title: 'Server-side Operations Data Table',
    tier: 'pro',
    summary:
      'Sortable, selectable, server-paginated ply-data-table with custom status badge cell, row actions dropdown, and search toolbar.',
    components: ['data-table', 'badge', 'button', 'dropdown-menu', 'input-group', 'icon', 'empty-state'],
    installCommand: makeInstall([
      'data-table',
      'badge',
      'button',
      'dropdown-menu',
      'input-group',
      'icon',
      'empty-state',
    ]),
    rules: [
      'Pro component data-table requires PLY_LICENSE_KEY set in your environment before running add.',
      'Hold table rows, total count, page, sort, and selected IDs in Angular signals (zoneless-safe).',
      'Project <ng-template plyTableCell="columnKey" let-row let-value="value"> for badges or action menus instead of forking the table.',
      'Color outline <ply-icon> sprites with Tailwind stroke-* classes (never text-*).',
    ],
    typescriptExample: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataTableComponent, DataTablePageChange, DataTableSortChange, TableCellDirective } from '../components/data-table/data-table.component';
import { TableColumn } from '../components/types';
import { BadgeComponent } from '../components/badge/badge.component';
import { BaseButtonDirective } from '../components/directives/button/ply-button.directive';
import { IconComponent } from '../components/icon/icon.component';

@Component({
  selector: 'app-orders-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataTableComponent, TableCellDirective, BadgeComponent, BaseButtonDirective, IconComponent],
  templateUrl: './orders-table.component.html',
})
export class OrdersTableComponent {
  readonly columns: TableColumn[] = [
    { key: 'id', label: 'Order', sortable: true, width: '120px' },
    { key: 'customer', label: 'Customer', sortable: true },
    { key: 'status', label: 'Status', sortable: true, width: '140px' },
    { key: 'total', label: 'Total', sortable: true, align: 'right', width: '120px' },
  ];

  readonly rows = signal([
    { id: 'ORD-1042', customer: 'Acme Corp', status: 'Paid', total: '$1,240.00' },
    { id: 'ORD-1043', customer: 'Northwind', status: 'Pending', total: '$420.00' },
  ]);
  readonly total = signal(42);
  readonly loading = signal(false);
  readonly selectedIds = signal<(string | number)[]>([]);

  onPage(ev: DataTablePageChange): void {
    // Fetch page ev.page with ev.pageSize and update rows.set(...) / total.set(...)
  }

  onSort(ev: DataTableSortChange): void {
    // Fetch sorted data by ev.column and ev.direction
  }
}`,
    templateExample: `<div class="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
  <ply-data-table
    [columns]="columns"
    [data]="rows()"
    [totalItems]="total()"
    [loading]="loading()"
    [(selected)]="selectedIds"
    serverSide
    sortable
    pageable
    selectable
    resizable
    (pageChange)="onPage($event)"
    (sortChange)="onSort($event)">
    <ng-template plyTableCell="status" let-value="value">
      <ply-badge [color]="value === 'Paid' ? 'success-light' : 'warning-light'" size="sm" shape="rounded">
        {{ value }}
      </ply-badge>
    </ng-template>
  </ply-data-table>
</div>`,
  },
  {
    slug: 'saas-settings',
    title: 'SaaS Account & Preferences Settings Page',
    tier: 'free',
    summary:
      'Tabbed settings form combining native input groups, sibling composite controls (combobox, tags-input), toggle rows, and toast confirmation.',
    components: ['tabs', 'card', 'input-group', 'combobox', 'tags-input', 'toggle', 'button', 'toast'],
    installCommand: makeInstall([
      'tabs',
      'card',
      'input-group',
      'combobox',
      'tags-input',
      'toggle',
      'button',
      'toast',
    ]),
    rules: [
      'ply-input-group ONLY projects [ply-input], [ply-textarea], and ply-mention-input. NEVER nest composite controls (ply-combobox, ply-tags-input, ply-multi-select, ply-select-tree, ply-phone-input) inside ply-input-group — place <ply-label> and the composite control as siblings instead.',
      'Use m-0! (with !important) on headings and paragraphs when resetting prose margins.',
      'Always pair light and dark surface classes (bg-white dark:bg-slate-800).',
    ],
    typescriptExample: `import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CardComponent } from '../components/card/card.component';
import { CardBodyComponent } from '../components/card/card-body/card-body.component';
import { InputGroupComponent } from '../components/input-group/input-group.component';
import { LabelComponent } from '../components/input-group/label/label.component';
import { BaseInputDirective } from '../components/directives/input-group/ply-input.directive';
import { ComboboxComponent } from '../components/combobox/combobox.component';
import { TagsInputComponent } from '../components/tags-input/tags-input.component';
import { ToggleComponent } from '../components/toggle/toggle.component';
import { BaseButtonDirective } from '../components/directives/button/ply-button.directive';
import { ToastService } from '../components/toast/toast.service';

@Component({
  selector: 'app-account-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    CardComponent,
    CardBodyComponent,
    InputGroupComponent,
    LabelComponent,
    BaseInputDirective,
    ComboboxComponent,
    TagsInputComponent,
    ToggleComponent,
    BaseButtonDirective,
  ],
  templateUrl: './account-settings.component.html',
})
export class AccountSettingsComponent {
  private readonly toast = inject(ToastService);

  readonly displayName = signal('Alex Morgan');
  readonly timezone = signal('UTC');
  readonly timezones = ['UTC', 'America/New_York', 'Europe/London', 'Europe/Sofia', 'Asia/Tokyo'];
  readonly skills = signal<string[]>(['Angular', 'Tailwind']);
  readonly emailAlerts = signal(true);

  save(): void {
    this.toast.success('Settings saved');
  }
}`,
    templateExample: `<ply-card class="max-w-2xl bg-white dark:bg-slate-800">
  <ply-card-body class="flex flex-col gap-5 p-6">
    <div>
      <h2 class="m-0! text-lg font-semibold text-slate-900 dark:text-slate-100">Profile settings</h2>
      <p class="m-0! mt-1 text-sm text-slate-500 dark:text-slate-400">Manage your workspace identity and notifications.</p>
    </div>

    <ply-input-group>
      <ply-label>Display name</ply-label>
      <input ply-input [ngModel]="displayName()" (ngModelChange)="displayName.set($event)" />
    </ply-input-group>

    <!-- Composite controls sit as siblings of ply-label, NOT inside ply-input-group -->
    <div class="flex flex-col gap-1.5">
      <ply-label>Timezone</ply-label>
      <ply-combobox [options]="timezones" [ngModel]="timezone()" (ngModelChange)="timezone.set($event)"></ply-combobox>
    </div>

    <div class="flex flex-col gap-1.5">
      <ply-label>Topics</ply-label>
      <ply-tags-input [ngModel]="skills()" (ngModelChange)="skills.set($event)" placeholder="Add topic…"></ply-tags-input>
    </div>

    <div class="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-4 dark:border-slate-700">
      <div>
        <p class="m-0! text-sm font-medium text-slate-900 dark:text-slate-100">Release notifications</p>
        <p class="m-0! text-xs text-slate-500 dark:text-slate-400">Email me when tracked components have updates.</p>
      </div>
      <ply-toggle [ngModel]="emailAlerts()" (ngModelChange)="emailAlerts.set($event)"></ply-toggle>
    </div>

    <div class="flex justify-end">
      <button type="button" ply-button color="primary" (click)="save()">Save changes</button>
    </div>
  </ply-card-body>
</ply-card>`,
  },
  {
    slug: 'auth-login-signup',
    title: 'Authentication Sign-In / Sign-Up Flow',
    tier: 'free',
    summary:
      'Accessible authentication card with email/password inputs, password strength meter, 2FA OTP verification step, and stable-width progress-button.',
    components: ['card', 'tabs', 'input-group', 'password-input', 'password-strength', 'otp-input', 'progress-button', 'alert'],
    installCommand: makeInstall([
      'card',
      'tabs',
      'input-group',
      'password-input',
      'password-strength',
      'otp-input',
      'progress-button',
      'alert',
    ]),
    rules: [
      'Use ply-progress-button [loading]="submitting()" for async submit buttons so width never jumps.',
      'Place ply-password-input and ply-otp-input outside ply-input-group with a sibling <ply-label>.',
      'Keep async loading/error state in signals so zoneless change detection updates immediately after fetch/Observable callbacks.',
    ],
    typescriptExample: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CardComponent } from '../components/card/card.component';
import { CardBodyComponent } from '../components/card/card-body/card-body.component';
import { InputGroupComponent } from '../components/input-group/input-group.component';
import { LabelComponent } from '../components/input-group/label/label.component';
import { BaseInputDirective } from '../components/directives/input-group/ply-input.directive';
import { PasswordInputComponent } from '../components/password-input/password-input.component';
import { ProgressButtonComponent } from '../components/progress-button/progress-button.component';
import { AlertComponent } from '../components/alert/alert.component';

@Component({
  selector: 'app-sign-in',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    CardComponent,
    CardBodyComponent,
    InputGroupComponent,
    LabelComponent,
    BaseInputDirective,
    PasswordInputComponent,
    ProgressButtonComponent,
    AlertComponent,
  ],
  templateUrl: './sign-in.component.html',
})
export class SignInComponent {
  readonly email = signal('');
  readonly password = signal('');
  readonly submitting = signal(false);
  readonly errorMsg = signal<string | null>(null);

  submit(): void {
    this.errorMsg.set(null);
    this.submitting.set(true);
    // Replace with real auth call; update signals in callback
  }
}`,
    templateExample: `<ply-card class="mx-auto max-w-md bg-white dark:bg-slate-800">
  <ply-card-body class="flex flex-col gap-4 p-6">
    <h1 class="m-0! text-xl font-bold text-slate-900 dark:text-slate-100">Sign in</h1>

    @if (errorMsg(); as err) {
      <ply-alert color="danger">{{ err }}</ply-alert>
    }

    <ply-input-group>
      <ply-label>Work email</ply-label>
      <input ply-input type="email" autocomplete="email" [ngModel]="email()" (ngModelChange)="email.set($event)" />
    </ply-input-group>

    <div class="flex flex-col gap-1.5">
      <ply-label>Password</ply-label>
      <ply-password-input [ngModel]="password()" (ngModelChange)="password.set($event)"></ply-password-input>
    </div>

    <ply-progress-button color="primary" class="w-full" [loading]="submitting()" (click)="submit()">
      Continue
    </ply-progress-button>
  </ply-card-body>
</ply-card>`,
  },
  {
    slug: 'ai-chat-copilot',
    title: 'Streaming AI Chat Copilot Surface',
    tier: 'free',
    summary:
      'Zoneless streaming AI chat view using ply-chat, auto-pinned ply-chat-scroller, message bubbles, attachments, and prompt input.',
    components: ['chat', 'avatar', 'badge', 'button', 'icon', 'code'],
    installCommand: makeInstall(['chat', 'avatar', 'badge', 'button', 'icon', 'code']),
    rules: [
      'Always store streaming message arrays and busy state in Angular signals so SSE / fetch stream chunks schedule zoneless renders.',
      'Wrap message lists in ply-chat-scroller so auto-scroll pins to bottom during streaming without fighting user scroll-up.',
    ],
    typescriptExample: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ChatComponent } from '../components/chat/chat.component';
import { ChatScrollerComponent } from '../components/chat/chat-scroller.component';
import { ChatMessageComponent } from '../components/chat/chat-message.component';
import { ChatBubbleComponent } from '../components/chat/chat-bubble.component';
import { ChatPromptComponent } from '../components/chat/chat-prompt.component';

interface Msg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

@Component({
  selector: 'app-ai-copilot',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ChatComponent,
    ChatScrollerComponent,
    ChatMessageComponent,
    ChatBubbleComponent,
    ChatPromptComponent,
  ],
  templateUrl: './ai-copilot.component.html',
})
export class AiCopilotComponent {
  readonly messages = signal<Msg[]>([
    { id: '1', role: 'assistant', text: 'Ask me anything about your workspace.' },
  ]);
  readonly streaming = signal(false);

  onSend(prompt: string): void {
    const trimmed = prompt.trim();
    if (!trimmed || this.streaming()) return;
    this.messages.update((list) => [...list, { id: crypto.randomUUID(), role: 'user', text: trimmed }]);
  }
}`,
    templateExample: `<ply-chat class="flex h-150 flex-col rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
  <ply-chat-scroller class="flex-1 p-4">
    @for (msg of messages(); track msg.id) {
      <ply-chat-message [align]="msg.role === 'user' ? 'end' : 'start'">
        <ply-chat-bubble [variant]="msg.role === 'user' ? 'primary' : 'default'">
          {{ msg.text }}
        </ply-chat-bubble>
      </ply-chat-message>
    }
  </ply-chat-scroller>
  <div class="border-t border-slate-200 p-3 dark:border-slate-800">
    <ply-chat-prompt [disabled]="streaming()" (submitted)="onSend($event)"></ply-chat-prompt>
  </div>
</ply-chat>`,
  },
  {
    slug: 'dashboard-shell',
    title: 'Responsive Application Shell + KPI Header',
    tier: 'pro',
    summary:
      'Collapsible sidebar + header dashboard shell with mobile focus-trapped drawer, KPI stat cards, and Cmd+K command palette.',
    components: ['shell', 'stat-card', 'command-palette', 'badge', 'avatar', 'button', 'icon'],
    installCommand: makeInstall([
      'shell',
      'stat-card',
      'command-palette',
      'badge',
      'avatar',
      'button',
      'icon',
    ]),
    rules: [
      'command-palette is Pro (requires PLY_LICENSE_KEY); shell and stat-card are Free (MIT) if you want a Free-only shell.',
      'Use ply-shell with mode="dashboard" for collapsible mini-rail + mobile drawer with built-in CdkTrapFocus.',
      'Verify every <ply-icon name="..."> exists in src/assets/icons.svg and color outline icons with stroke-*.',
    ],
    typescriptExample: `import { ChangeDetectionStrategy, Component, HostListener, signal } from '@angular/core';
import { ShellComponent } from '../components/shell/shell.component';
import { ShellSidebarComponent } from '../components/shell/shell-sidebar/shell-sidebar.component';
import { ShellHeaderComponent } from '../components/shell/shell-header/shell-header.component';
import { ShellContentComponent } from '../components/shell/shell-content/shell-content.component';
import { ShellToggleComponent } from '../components/shell/shell-toggle/shell-toggle.component';
import { ShellNavComponent } from '../components/shell/shell-nav/shell-nav.component';
import { ShellNavItemComponent } from '../components/shell/shell-nav-item/shell-nav-item.component';
import { StatCardComponent } from '../components/stat-card/stat-card.component';
import { CommandPaletteComponent, CommandItem } from '../components/command-palette/command-palette.component';

@Component({
  selector: 'app-workspace-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ShellComponent,
    ShellSidebarComponent,
    ShellHeaderComponent,
    ShellContentComponent,
    ShellToggleComponent,
    ShellNavComponent,
    ShellNavItemComponent,
    StatCardComponent,
    CommandPaletteComponent,
  ],
  templateUrl: './workspace-shell.component.html',
})
export class WorkspaceShellComponent {
  readonly paletteOpen = signal(false);
  readonly commands: CommandItem[] = [
    { id: 'overview', label: 'Go to Overview', group: 'Navigation', icon: 'home' },
    { id: 'settings', label: 'Open Settings', group: 'Navigation', icon: 'settings' },
  ];

  @HostListener('document:keydown', ['$event'])
  onKeydown(ev: KeyboardEvent): void {
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
      ev.preventDefault();
      this.paletteOpen.update((v) => !v);
    }
  }
}`,
    templateExample: `<ply-command-palette [(open)]="paletteOpen" [items]="commands"></ply-command-palette>

<ply-shell mode="dashboard" class="h-screen">
  <ply-shell-sidebar>
    <ply-shell-nav>
      <ply-shell-nav-item icon="home" label="Overview" [active]="true"></ply-shell-nav-item>
      <ply-shell-nav-item icon="users" label="Customers"></ply-shell-nav-item>
      <ply-shell-nav-item icon="settings" label="Settings"></ply-shell-nav-item>
    </ply-shell-nav>
  </ply-shell-sidebar>

  <ply-shell-header class="flex items-center justify-between px-4">
    <div class="flex items-center gap-2">
      <ply-shell-toggle></ply-shell-toggle>
      <h1 class="m-0! text-base font-semibold text-slate-900 dark:text-slate-100">Overview</h1>
    </div>
  </ply-shell-header>

  <ply-shell-content class="p-6">
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <ply-stat-card label="Monthly Revenue" value="$48,290" trend="+12.4%" trendDirection="up" icon="trend-up"></ply-stat-card>
      <ply-stat-card label="Active Seats" value="1,284" trend="+4.1%" trendDirection="up" icon="users"></ply-stat-card>
    </div>
  </ply-shell-content>
</ply-shell>`,
  },
];

export function findRecipe(query?: string | null): PlyRecipe | null {
  const q = (query ?? '').trim().toLowerCase();
  if (!q || q === 'list' || q === 'all') return null;
  const exact = PLY_RECIPES.find((r) => r.slug === q);
  if (exact) return exact;
  return (
    PLY_RECIPES.find(
      (r) =>
        r.slug.includes(q) ||
        q.includes(r.slug) ||
        r.title.toLowerCase().includes(q) ||
        r.components.some((c) => c === q)
    ) ?? null
  );
}
