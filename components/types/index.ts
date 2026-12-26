export type AlertColor = '' | 'primary' | 'success' | 'danger' | 'accent' | 'warning';
export type AlertVariant = 'soft' | 'solid' | 'outline';
export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'full';
export type AvatarShape = 'circle' | 'square';
export type AvatarStatus = 'active' | 'inactive';
export type BadgeColor =
  | 'primary'
  | 'danger'
  | 'success'
  | 'accent'
  | 'warning'
  | 'default'
  | 'transparent'
  | 'slate-light'
  | 'primary-light'
  | 'danger-light'
  | 'success-light'
  | 'accent-light'
  | 'warning-light';
export type BadgeSize = 'sm' | 'md' | 'default' | 'lg' | 'xl';
export type BadgeShape = 'rectangular' | 'circle' | 'rounded' | 'pill';
export type CheckboxColor = 'primary' | 'danger' | 'success' | 'accent' | 'warning';
/**
 * Screen edge for a drawer. `left` / `right` stay on that physical edge.
 * `start` / `end` follow `dir` (`end` is the right in LTR and the left in RTL).
 */
export type DrawerPosition = 'left' | 'right' | 'top' | 'bottom' | 'start' | 'end';
export type DrawerSize = 'sm' | 'md' | 'lg' | 'xl' | string;
export type FileUploadVariant = 'input' | 'button' | 'dropzone' | 'icon';
export type FileUploadButtonColor = 'primary' | 'danger' | 'success' | 'warning' | 'accent' | '';
export type FileUploadButtonVariant = 'solid' | 'stroked';
export type ProgressColor = 'primary' | 'success' | 'danger' | 'warning' | 'accent';
export type ProgressSize = 'sm' | 'md' | 'default' | 'lg' | 'xl';

/** Semantic color for a meter-group segment (same palette as progress). */
export type MeterGroupColor = ProgressColor;

/** Size / thickness of the meter-group bar. */
export type MeterGroupSize = ProgressSize;

/** A single segment in a {@link MeterGroupComponent}. */
export interface MeterGroupItem {
  /** Display label for the legend. */
  label: string;
  /** Absolute value used to compute width share of the bar. */
  value: number;
  /** Segment color. Defaults by cycling the palette when omitted. */
  color?: MeterGroupColor;
  /** Optional `ply-icon` name shown in the legend. */
  icon?: string;
}
export type QuoteVariant = 'default' | 'border-left' | 'icon-top' | 'avatar-left';
export type RadioColor = 'primary' | 'danger' | 'success' | 'accent' | 'warning';
export type SpinnerColor = 'primary' | 'success' | 'danger' | 'warning' | 'accent' | 'inverted';
export type SpinnerSize = 'sm' | 'md' | 'default' | 'lg' | 'xl';
export type ToggleColor = 'primary' | 'danger' | 'success' | 'accent' | 'warning';
export type ToggleSize = 'sm' | 'md' | 'default' | 'lg';
export type ToggleShape = 'rounded' | 'square' | 'smooth';
export type GroupButtonColor = 'primary' | 'success' | 'danger' | 'warning' | 'accent' | 'transparent' | 'default';
export type GroupButtonSize = 'sm' | 'md' | 'default' | 'lg' | 'xl' | 'xxl';
export type ButtonColor =
  | 'primary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'accent'
  | 'white'
  | 'black'
  | 'default'
  | 'secondary'
  | 'dark'
  | 'slate'
  | 'transparent';
export type ButtonSize = 'sm' | 'default' | 'md' | 'lg' | 'xl' | 'xxl';
export type IconButtonColor =
  | 'primary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'accent'
  | 'white'
  | 'black'
  | 'default'
  | 'secondary'
  | 'inverted'
  | 'transparent';
export type IconButtonSize = 'sm' | 'md' | 'default' | 'lg' | 'xl' | 'xxl';
export type IconStrokedButtonColor =
  | 'primary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'accent'
  | 'white'
  | 'black'
  | 'transparent'
  | 'default';
export type IconStrokedButtonSize = 'sm' | 'md' | 'default' | 'lg' | 'xl' | 'xxl';

/** Force sidenav chrome for demos/previews; `auto` follows the `lg` breakpoint. */
export type SidenavLayoutMode = 'auto' | 'mobile' | 'desktop';

/** Force shell chrome for demos/previews; `auto` follows viewport breakpoints. */
export type ShellLayoutMode = 'auto' | 'mobile' | 'desktop';

/**
 * `page` = marketing / content shell (hamburger drawer under 991px, no mini).
 * `dashboard` = app shell with expanded / mini / mobile rail.
 */
export type ShellMode = 'page' | 'dashboard';

/** Which edge a `ply-shell` sidebar occupies. */
export type ShellSide = 'left' | 'right';

/** @deprecated Use {@link ShellSide}. */
export type PageShellSide = ShellSide;

/** Dashboard rail layout derived from breakpoints. */
export type ShellRailMode = 'expanded' | 'mini' | 'mobile';
export type LinkColor = 'primary' | 'success' | 'danger' | 'warning' | 'accent' | 'default' | 'secondary';
export type LinkSize = 'sm' | 'md' | 'default' | 'lg' | 'xl';
export type StrokedButtonColor =
  | 'primary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'accent'
  | 'white'
  | 'black'
  | 'default'
  | 'secondary'
  | 'dark'
  | 'slate'
  | 'transparent';
export type StrokedButtonSize = 'sm' | 'md' | 'default' | 'lg' | 'xl' | 'xxl';
export type DropdownPlacement = 'start' | 'end' | 'left' | 'right' | 'top-start' | 'top-end';

/** Tooltip position relative to the host (use `tooltipPlacement` in templates). */
export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

export type SkeletonVariant = 'text' | 'circular' | 'rectangular' | 'card' | 'table-row';

export type ChipColor = '' | 'primary' | 'success' | 'danger' | 'warning' | 'accent';
export type ChipSize = 'sm' | 'md' | 'default' | 'lg';

export type ToastColor = 'primary' | 'success' | 'danger' | 'warning' | 'accent';
/**
 * Viewport corner for a toast. `left` / `right` are physical.
 * `start` / `end` follow `dir` (`top-end` is top-right in LTR, top-left in RTL).
 */
export type ToastPosition =
  | 'top-right'
  | 'top-left'
  | 'bottom-right'
  | 'bottom-left'
  | 'top-center'
  | 'bottom-center'
  | 'top-start'
  | 'top-end'
  | 'bottom-start'
  | 'bottom-end';

/** Optional button rendered on a toast. `dismiss` defaults to true after click. */
export interface ToastAction {
  label: string;
  onClick: () => void;
  dismiss?: boolean;
}

/** Option row for {@link ComboboxComponent}. */
export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
  description?: string;
}

/** 12-hour or 24-hour clock for {@link TimePickerComponent}. */
export type TimePickerHourCycle = '12' | '24';

/** Role of a message in {@link ChatComponent}. */
export type ChatRole = 'user' | 'assistant' | 'system' | 'tool';

/** Lifecycle of a tool-call row in {@link ChatComponent}. */
export type ChatToolStatus = 'pending' | 'running' | 'done' | 'error';

/** A single turn in {@link ChatComponent}. */
/** A file chip under a chat bubble. */
export interface ChatAttachment {
  name: string;
  /** Size or kind, such as "24 KB". */
  detail?: string;
}

/** Model selector option for {@link ChatPromptComponent}. */
export interface ChatModelOption {
  id: string;
  label: string;
  badge?: string;
}

/** Slash-command suggestion for {@link ChatPromptComponent} (`/` trigger). */
export interface ChatSlashCommand {
  /** Command token without leading slash, e.g. `'fix'` or `'summarize'`. */
  command: string;
  label: string;
  description?: string;
}

/** Lifecycle status for {@link ThoughtTraceComponent}. */
export type ThoughtTraceStatus = 'streaming' | 'done';

/** One reasoning step rendered inside {@link ThoughtTraceComponent}. */
export interface ThoughtStep {
  id: string;
  title: string;
  detail?: string;
  status?: 'pending' | 'running' | 'done';
}

/** Lifecycle status for {@link ToolCallComponent}. */
export type ToolCallStatus = 'pending' | 'running' | 'awaiting-approval' | 'success' | 'error';

/** Display layout for {@link DiffViewerComponent}. */
export type DiffViewerMode = 'unified' | 'split';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  name?: string;
  avatarUrl?: string;
  /** Optional short time string shown below the bubble (e.g. "2:45 PM"). */
  timestamp?: string;
  streaming?: boolean;
  toolName?: string;
  toolStatus?: ChatToolStatus;
  attachments?: ChatAttachment[];
}

export type SliderColor = 'primary' | 'success' | 'danger' | 'warning' | 'accent';

/** Selected span for `ply-dual-range-slider` (start ≤ end). */
export interface DualRangeValue { start: number; end: number }

/** Panel layout for `ply-splitter`. */
export type SplitterOrientation = 'horizontal' | 'vertical';

export type TableSortDirection = 'asc' | 'desc' | '';
export interface TableColumn {
  /** Property on each row. Default cells interpolate `row[key]`; override with `plyTableCell`. */
  key: string;
  label: string;
  sortable?: boolean;
  /** Initial CSS width (`120px`, `20%`). Used as the start width when the table is resizable or pinned. */
  width?: string;
  /** Minimum CSS width while dragging a resize handle. Defaults to `80px`. */
  minWidth?: string;
  /** When the table is `resizable`, set `false` to lock this column. */
  resizable?: boolean;
  /** When true (default when table is `filterable`), this column shows a filter field in the filter row. */
  filterable?: boolean;
  align?: 'left' | 'center' | 'right';
  /** Pin this column to the inline-start or inline-end edge during horizontal scrolling (`'start' | 'end'`). */
  pinned?: 'start' | 'end';
  /** Allow double-click or F2/Enter inline cell editing on this column. */
  editable?: boolean;
  /** When `columnToggle` is enabled, set `false` to keep this column locked visible in the Columns menu. */
  hideable?: boolean;
}

/** Emitted when an inline cell edit is committed on {@link DataTableComponent}. */
export interface DataTableCellEditEvent<T = Record<string, unknown>> {
  row: T;
  rowId: string | number | undefined;
  rowIndex: number;
  key: string;
  oldValue: unknown;
  newValue: unknown;
}

/** Page change from a data table paginator. */
export interface DataTablePageChange {
  page: number;
  pageSize: number;
}

/** Sort change from a data header. */
export interface DataTableSortChange {
  key: string;
  direction: TableSortDirection;
}

// New component types
export type TimelineColor ='primary' | 'success' | 'danger' | 'warning' | 'accent' | 'default';
export type StatCardColor = 'primary' | 'success' | 'danger' | 'warning' | 'accent' | 'default';
/** Classic = icon-left KPI tile; metric = Motif-style vertical stack with delta pill + sparkline. */
export type StatCardVariant = 'classic' | 'metric';
export type PopoverPlacement =
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'top-start'
  | 'top-end'
  | 'bottom-start'
  | 'bottom-end';

/** 'auto' fits content, 'half'/'full' are viewport fractions, or pass a custom CSS height value (e.g. '420px'). */
export type BottomSheetHeight = 'auto' | 'half' | 'full' | string;

/**
 * Corner for scroll buttons and speed dials.
 * `start` / `end` follow `dir`; `left` / `right` stay on that physical edge.
 */
export type ScrollButtonPosition =
  | 'bottom-right'
  | 'bottom-left'
  | 'top-right'
  | 'top-left'
  | 'bottom-start'
  | 'bottom-end'
  | 'top-start'
  | 'top-end';

/** Direction actions expand from a speed-dial trigger. */
export type SpeedDialDirection = 'up' | 'down' | 'left' | 'right';

/** Corner placement for a fixed/absolute speed dial. */
export type SpeedDialPosition = ScrollButtonPosition;

export type { ScrollContainerTarget } from '../scroll-container/scroll-container';

/** Stored choice from {@link CookieBannerComponent}. */
export type CookieConsent = 'accepted' | 'rejected';

/** Semantic color for {@link ChartComponent} series and segments. */
export type ChartColor = SliderColor;

/** Supported chart visualizations in {@link ChartComponent}. */
export type ChartType =
  | 'line'
  | 'bar'
  | 'horizontal-bar'
  | 'stacked-bar'
  | 'area'
  | 'donut'
  | 'pie'
  | 'sparkline'
  | 'heatmap';

/** One named comparison series for multi-line / multi-area charts in {@link ChartComponent}. */
export interface ChartSeries {
  name: string;
  color?: ChartColor;
  data: ChartDataPoint[];
}

/** One matrix cell for `type="heatmap"` in {@link ChartComponent}. */
export interface ChartHeatmapCell {
  row: string;
  col: string;
  value: number;
}

/** Axis orientation for {@link SortableComponent}. */
export type SortableOrientation = 'vertical' | 'horizontal';

/** Supported field types in {@link FilterBarComponent}. */
export type FilterFieldType = 'enum' | 'text' | 'number' | 'date';

/** Comparison operator for {@link FilterToken}. */
export type FilterOperator = 'is' | 'is_not' | 'is_any_of' | 'contains' | 'gt' | 'lt';

/** Selectable option for an `'enum'` field in {@link FilterBarComponent}. */
export interface FilterFieldOption {
  value: string;
  label: string;
}

/** Facet field definition passed to {@link FilterBarComponent}. */
export interface FilterFieldDef {
  key: string;
  label: string;
  type: FilterFieldType;
  icon?: string;
  placeholder?: string;
  options?: FilterFieldOption[];
}

/** Active filter chip value emitted by {@link FilterBarComponent}. */
export interface FilterToken {
  id: string;
  field: string;
  operator: FilterOperator;
  values: string[];
}

/** Pre-configured filter preset pill for {@link FilterBarComponent}. */
export interface FilterSavedView {
  id: string;
  label: string;
  filters: Omit<FilterToken, 'id'>[];
}

/** Single coachmark step in {@link TourComponent}. */
export interface TourStep {
  id: string;
  title: string;
  description: string;
  /** CSS selector of the target DOM element to spotlight (optional; falls back to centered card). */
  targetSelector?: string;
  placement?: 'top' | 'bottom' | 'left' | 'right';
}

/** One slice of a stacked bar in {@link ChartDataPoint.segments}. */
export interface ChartSegment {
  /** Series name shown in the legend and tooltip. */
  label: string;
  /** Numeric value of this slice. */
  value: number;
  /** Optional color. Falls back to the chart palette. */
  color?: ChartColor;
}

/** A single data point for {@link ChartComponent}. */
export interface ChartDataPoint {
  /** Category label (x-axis, legend, or tooltip). */
  label: string;
  /** Numeric value. Ignored for stacked bars that set `segments`. */
  value: number;
  /** Optional per-point color override. */
  color?: ChartColor;
  /** Stacked-bar slices. When set, the bar height is their sum. */
  segments?: ChartSegment[];
}
