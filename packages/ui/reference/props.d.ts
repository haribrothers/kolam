// Reference prop types for the core components. The Base UI variant is the default API; Radix
// variants differ only in three documented places: a custom trigger (`render` on Base UI,
// `asChild` on Radix), a menu item's action (`onClick` vs `onSelect`) and the slider value
// (`number | number[]` vs `number[]`). CI compares the public props of every component with this
// file (test/props.test.ts).
import type * as React from "react";
import type { Temporal } from "temporal-polyfill";

type TreeItem = { id: string; label: string; children?: TreeItem[] };

export interface ButtonProps {
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
  size?: "sm" | "md" | "lg" | "icon";
  loading?: boolean /** Base UI: render as another element */;
  render?: React.ReactElement /** Radix variant only */;
  asChild?: boolean;
}
export declare function Button(
  props: ButtonProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface ButtonGroupProps {
  orientation?: "horizontal" | "vertical";
  attached?: boolean;
  "aria-label": string;
}
export declare function ButtonGroup(
  props: ButtonGroupProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface ToggleProps {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  variant?: "default" | "outline";
  size?: "sm" | "md" | "lg";
}
export declare function Toggle(
  props: ToggleProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface ToggleGroupProps {
  type: "single" | "multiple";
  value?: string | string[];
  onValueChange?: (
    value: string | string[],
  ) => void /** single mode: the only pressed item can't be turned off */;
  required?: boolean;
  variant?: "default" | "outline";
  size?: "sm" | "md" | "lg";
}
export declare function ToggleGroup(
  props: ToggleGroupProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface SegmentedControlProps {
  options: { value: string; label: React.ReactNode; disabled?: boolean }[];
  value?: string;
  onValueChange?: (value: string) => void;
  size?: "sm" | "md";
  fullWidth?: boolean;
}
export declare function SegmentedControl(
  props: SegmentedControlProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface CopyButtonProps {
  value: string;
  label?: string;
  onCopy?: (value: string) => void;
  size?: "sm" | "md";
}
export declare function CopyButton(
  props: CopyButtonProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface CodeBlockTab {
  label: string;
  code: string;
  language?: string;
}
export interface CodeBlockProps {
  code?: string;
  language?: string;
  tabs?: CodeBlockTab[];
  title?: string;
  variant?: "code" | "terminal" | "diff";
  size?: "sm" | "md";
  lineNumbers?: boolean;
  highlight?: number[];
  collapseAfter?: number | false;
  wrap?: boolean;
}
export declare function CodeBlock(
  props: CodeBlockProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface BubbleProps {
  variant?: "default" | "primary" | "outline" | "ghost";
  align?: "start" | "end" /** place in a run from one sender; corners on the grouped side are 4 */;
  group?: "single" | "first" | "middle" | "last";
  reactions?: {
    id: string;
    label: string;
    icon: React.ReactNode;
    count: number;
    pressed?: boolean;
  }[];
  onReactionChange?: (
    id: string,
    pressed: boolean,
  ) => void /** lines shown before "Show more"; no folding when unset */;
  collapseAfter?: number;
}
export declare function Bubble(
  props: BubbleProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface MessageProps {
  role: "user" | "assistant" | "system";
  /** Markdown; raw HTML is escaped and only http, https and mailto links render */
  content?: string;
  name?: string;
  avatar?: React.ReactNode;
  /** shown after the name, e.g. "10:42" */
  time?: string;
  /** caret after the last word; actions stay hidden */
  streaming?: boolean;
  error?: React.ReactNode;
  attachments?: React.ReactNode;
  trace?: React.ReactNode;
  /** shows "Try again" */
  onRetry?: () => void;
  /** shows "Good reply" */
  onFeedback?: (value: "good" | "bad" | null) => void;
  /** both adds "Bad reply" */
  feedback?: "good" | "both";
  /** user messages: shows "Edit message" */
  onEdit?: () => void;
  /** replaces the default actions */
  actions?: React.ReactNode;
  /** always keeps the actions in sight */
  showActions?: "hover" | "always";
  /** remote images render as links unless this returns true */
  allowImage?: (url: string) => boolean;
}
export declare function Message(
  props: MessageProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface MarkerProps {
  variant?: "status" | "note" | "separator" | "bordered";
  label: React.ReactNode;
  /** status only */
  state?: "running" | "done";
  icon?: React.ReactNode;
  tone?: "default" | "accent";
  action?: React.ReactNode;
}
export declare function Marker(
  props: MarkerProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface AttachmentProps {
  name: string;
  /** type and size, such as "PDF · 2.4 MB" */
  detail?: string;
  kind?: "file" | "image";
  src?: string;
  /** the name, or the picture, becomes a link */
  href?: string;
  /** 0–100 while uploading */
  progress?: number;
  error?: string;
  /** without it the attachment is read only */
  onRemove?: () => void;
}
export declare function Attachment(
  props: AttachmentProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface TraceStep {
  id: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  status: "pending" | "running" | "done" | "failed" | "skipped";
  /** such as "1.2 s" */
  duration?: string;
  input?: unknown;
  output?: unknown;
  detail?: React.ReactNode;
  /** a subagent's steps */
  steps?: TraceStep[];
}
export interface TraceProps {
  steps: TraceStep[];
  variant?: "default" | "compact";
  open?: string[];
  onOpenChange?: (ids: string[]) => void;
  /** default "Steps" */
  "aria-label"?: string;
}
export declare function Trace(
  props: TraceProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface PromptInputModel {
  value: string;
  label: string;
  description?: string;
}
export interface PromptInputMention {
  id: string;
  label: string;
  icon?: React.ReactNode;
}
export interface PromptInputCommand {
  name: string;
  description?: string;
}
export interface PromptInputProps {
  value?: string;
  onValueChange?: (value: string) => void;
  onSubmit: (message: { text: string; files: File[]; mentions?: PromptInputMention[] }) => void;
  /** "streaming" turns Send into Stop */
  status?: "ready" | "streaming";
  onStop?: () => void;
  placeholder?: string;
  attachments?: React.ReactNode;
  /** the files the app shows as attachments; when set, onSubmit sends exactly these */
  files?: File[];
  /** shows "Attach files"; pasted files arrive here too */
  onAttach?: (files: File[]) => void;
  /** content of the "Tools" menu */
  tools?: React.ReactNode;
  models?: PromptInputModel[];
  model?: string;
  onModelChange?: (value: string) => void;
  /** controls after the model menu, such as toggles */
  toolbar?: React.ReactNode;
  /** controls just before Send */
  toolbarEnd?: React.ReactNode;
  /** start: a round plus button before the text */
  attachPlacement?: "toolbar" | "start";
  /** offered after "@" */
  mentions?: PromptInputMention[];
  /** offered after "/" at the start */
  commands?: PromptInputCommand[];
  /** attachments alone don't enable Send */
  requireText?: boolean;
  /** the text area, to focus it from outside */
  inputRef?: React.Ref<HTMLTextAreaElement>;
  disabled?: boolean;
  note?: React.ReactNode;
  variant?: "default" | "compact";
  maxLength?: number;
  /** the counter shows from this many characters */
  countFrom?: number;
}
export declare function PromptInput(
  props: PromptInputProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface MessageScrollerProps {
  /** default true; false keeps the reader's place even at the bottom */
  followNewest?: boolean;
  /** messages that arrived while scrolled up; shown on the jump button */
  newCount?: number;
  streaming?: boolean;
  /** announced once when streaming ends; default "Reply ready" */
  readyAnnouncement?: string;
  loadingOlder?: boolean;
  onLoadOlder?: () => void;
  /** called with true when the reader reaches the bottom (within 32 px) and false when they leave it */
  onAtBottomChange?: (atBottom: boolean) => void;
  empty?: React.ReactNode;
  /** default "Conversation" */
  "aria-label"?: string;
}
export declare function MessageScroller(
  props: MessageScrollerProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface InputProps {
  size?: "sm" | "md" | "lg";
  invalid?: boolean;
  start?: React.ReactNode;
  end?: React.ReactNode;
  clearable?: boolean;
}
export declare function Input(
  props: InputProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface LabelProps {
  required?: boolean;
  optional?: boolean;
  htmlFor?: string;
}
export declare function Label(
  props: LabelProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface FieldProps {
  label: React.ReactNode;
  description?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  orientation?: "vertical" | "horizontal";
}
export declare function Field(
  props: FieldProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface TextareaProps {
  autoGrow?: boolean;
  minRows?: number;
  maxRows?: number;
  showCount?: boolean;
  invalid?: boolean;
}
export declare function Textarea(
  props: TextareaProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface InputGroupProps {
  start?: React.ReactNode;
  end?: React.ReactNode;
  size?: "sm" | "md" | "lg";
}
export declare function InputGroup(
  props: InputGroupProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface NumberFieldProps {
  value?: number;
  onValueChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  format?: Intl.NumberFormatOptions;
}
export declare function NumberField(
  props: NumberFieldProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface InputOtpProps {
  length?: 4 | 6 | 8;
  value?: string;
  onValueChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  pattern?: "digits" | "alphanumeric";
}
export declare function InputOtp(
  props: InputOtpProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface CheckboxProps {
  checked?: boolean | "indeterminate";
  onCheckedChange?: (checked: boolean) => void;
  invalid?: boolean;
}
export declare function Checkbox(
  props: CheckboxProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface RadioGroupProps {
  value?: string;
  onValueChange?: (value: string) => void;
  orientation?: "vertical" | "horizontal";
  variant?: "default" | "cards";
}
export declare function RadioGroup(
  props: RadioGroupProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface SwitchProps {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  size?: "sm" | "md";
}
export declare function Switch(
  props: SwitchProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface SliderProps {
  /** Base UI: number for one thumb, number[] for a range. Radix variant: always number[] */ value?:
    | number
    | number[];
  onValueChange?: (value: number | number[]) => void;
  min?: number;
  max?: number;
  step?: number;
  marks?: number[];
  showValue?: boolean;
}
export declare function Slider(
  props: SliderProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface SelectProps {
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  size?: "sm" | "md" | "lg";
  invalid?: boolean;
}
export declare function Select(
  props: SelectProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface NativeSelectProps {
  size?: "sm" | "md" | "lg";
  invalid?: boolean;
}
export declare function NativeSelect(
  props: NativeSelectProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface ComboboxProps {
  items: { value: string; label: string }[];
  value?: string | string[];
  onValueChange?: (value: string | string[]) => void;
  multiple?: boolean;
  creatable?: boolean;
  emptyMessage?: React.ReactNode;
}
export declare function Combobox(
  props: ComboboxProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface AutocompleteProps {
  value?: string;
  onValueChange?: (value: string) => void;
  getSuggestions: (query: string) => string[] | Promise<string[]>;
}
export declare function Autocomplete(
  props: AutocompleteProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface TagsInputProps {
  value?: string[];
  onValueChange?: (value: string[]) => void;
  max?: number;
  validate?: (tag: string) => string | null;
  suggestions?: string[];
}
export declare function TagsInput(
  props: TagsInputProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface PhoneInputProps {
  value?: string;
  onValueChange?: (e164: string) => void;
  defaultCountry?: string;
  countries?: string[];
}
export declare function PhoneInput(
  props: PhoneInputProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface ColorPickerProps {
  value?: string;
  onValueChange?: (hex: string) => void;
  swatches?: string[];
  alpha?: boolean;
  contrastAgainst?: string;
}
export declare function ColorPicker(
  props: ColorPickerProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface FileUploadProps {
  accept?: string;
  maxSize?: number;
  multiple?: boolean;
  onUpload: (file: File, progress: (pct: number) => void) => Promise<void>;
  variant?: "dropzone" | "button" | "image";
}
export declare function FileUpload(
  props: FileUploadProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface QuestionnaireProps {
  questions: {
    id: string;
    prompt: string;
    description?: string;
    type: "single" | "multiple" | "text";
    options?: { value: string; label: string; detail?: string }[];
    optional?: boolean;
  }[];
  onComplete: (answers: Record<string, unknown>) => void;
}
export declare function Questionnaire(
  props: QuestionnaireProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface DialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  size?: "sm" | "md" | "lg" | "full" /** "auto": bottom drawer under 640 px */;
  adaptive?: "auto" | "dialog" | "drawer";
}
export declare function Dialog(
  props: DialogProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface AlertDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  destructive?: boolean;
  confirmText?: string;
  onConfirm: () => void | Promise<void>;
}
export declare function AlertDialog(
  props: AlertDialogProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface DrawerProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  snapPoints?: (number | string)[];
  modal?: boolean;
}
export declare function Drawer(
  props: DrawerProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface SheetProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: "right" | "left" | "top" | "bottom";
  size?: "sm" | "md" | "lg";
}
export declare function Sheet(
  props: SheetProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface PopoverProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  arrow?: boolean;
}
export declare function Popover(
  props: PopoverProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface HoverCardProps {
  /** default 600 */ openDelay?: number /** default 300 */;
  closeDelay?: number;
}
export declare function HoverCard(
  props: HoverCardProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface TooltipProps {
  content: React.ReactNode;
  shortcut?: string;
  side?: "top" | "right" | "bottom" | "left";
  delay?: number;
}
export declare function Tooltip(
  props: TooltipProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface DropdownMenuProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: "start" | "center" | "end";
}
export declare function DropdownMenu(
  props: DropdownMenuProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface ContextMenuProps {
  onOpenChange?: (open: boolean) => void;
}
export declare function ContextMenu(
  props: ContextMenuProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface TabsProps {
  value?: string;
  onValueChange?: (value: string) => void;
  variant?: "underline" | "pill";
  orientation?: "horizontal" | "vertical";
  activationMode?: "automatic" | "manual";
}
export declare function Tabs(
  props: TabsProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface BreadcrumbProps {
  items: { label: string; href?: string }[];
  maxItems?: number;
}
export declare function Breadcrumb(
  props: BreadcrumbProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface PaginationProps {
  page: number;
  pageCount: number;
  onPageChange?: (page: number) => void;
  getHref?: (page: number) => string;
  variant?: "numbered" | "compact";
}
export declare function Pagination(
  props: PaginationProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface NavigationMenuProps {
  items: {
    label: string;
    href?: string;
    content?: React.ReactNode;
    active?: boolean;
    className?: string;
  }[];
  chevrons?: boolean;
}
export declare function NavigationMenu(
  props: NavigationMenuProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface MenubarProps {
  menus: { label: string; items: React.ReactNode }[];
}
export declare function Menubar(
  props: MenubarProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface SidebarProps {
  /** cookie that keeps the collapsed state; default 'kolam-sidebar-state' */ storageKey?: string;
  collapsible?:
    | "icon"
    | "offcanvas"
    | "none" /** 'inset' follows the layout style; never set it per instance to mix styles */;
  variant?: "default" | "floating" | "inset";
  defaultOpen?: boolean;
  side?: "left" | "right";
}
export declare function Sidebar(
  props: SidebarProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface CommandPaletteProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  placeholder?: string;
  emptyMessage?: React.ReactNode;
}
export declare function CommandPalette(
  props: CommandPaletteProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface StepperProps {
  steps: {
    label: string;
    description?: string;
    status?: "complete" | "current" | "upcoming" | "error" | "skipped";
  }[];
  orientation?: "horizontal" | "vertical";
  clickable?: boolean;
}
export declare function Stepper(
  props: StepperProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface ToolbarProps {
  "aria-label": string;
  orientation?: "horizontal" | "vertical";
  overflow?: boolean;
}
export declare function Toolbar(
  props: ToolbarProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface AvatarProps {
  src?: string;
  alt?: string /** initials come from name (fallback: seed) */;
  name?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  shape?: "circle" | "square";
  status?:
    | "online"
    | "away"
    | "offline" /** phase 3 (04-icons-illustrations): defaults to name; picks tint and generated art */;
  seed?: string /** phase 3: what shows without a photo; default 'initials' */;
  fallback?: "initials" | "kolam" | "geometric";
}
export declare function Avatar(
  props: AvatarProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface AvatarGroupProps {
  /** avatars shown before "+N" */ max?: number;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
}
export declare function AvatarGroup(
  props: AvatarGroupProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface IconProps {
  /** a Kolam icon name (names.json); a name the pack lacks is drawn by Lucide */
  name: import("@kolamui/icons").IconName;
  /** sm 14, md 16 (default), lg 20, or px */
  size?: "sm" | "md" | "lg" | number;
  /** stroke packs only; 1 to 3, default 2 */
  strokeWidth?: number;
  /** without it the icon is hidden from assistive tech */
  label?: string;
}
export declare function Icon(props: IconProps & { className?: string }): React.ReactElement;
export interface IllustrationProps {
  /** a built-in drawing, or '<pack>/<name>' from `kolam illustrations add-pack` */
  name?:
    | "empty-inbox"
    | "no-results"
    | "success"
    | "not-found"
    | "offline"
    | "welcome"
    | `${string}/${string}`;
  /** your own art instead of a name: an SVG component or an image URL (US-ICN-11) */
  src?: React.ComponentType<React.SVGProps<SVGSVGElement>> | string;
  /** px, default 160; 120 inside EmptyState */
  size?: number;
  /** without it the drawing is hidden from assistive tech */
  title?: string;
}
export declare function Illustration(
  props: IllustrationProps & { className?: string },
): React.ReactElement;
export interface BadgeProps {
  variant?:
    | "default"
    | "secondary"
    | "outline"
    | "accent"
    | "info"
    | "success"
    | "warning"
    | "danger";
  size?: "sm" | "md";
  dot?: boolean;
  /** a long label shrinks and ends with an ellipsis */
  truncate?: boolean;
  onRemove?: () => void;
}
export declare function Badge(
  props: BadgeProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface ItemProps {
  variant?: "default" | "outline" | "muted";
  size?: "sm" | "md";
  selected?: boolean;
  render?: React.ReactElement /** Radix variant only */;
  asChild?: boolean;
}
export declare function Item(
  props: ItemProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface KbdProps {
  keys: string[];
}
export declare function Kbd(
  props: KbdProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface TableProps {
  density?: "default" | "compact";
  striped?: boolean;
  stickyHeader?: boolean;
}
export declare function Table(
  props: TableProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface TreeViewProps {
  items: TreeItem[];
  expanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  selected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  checkboxes?: boolean;
  loadChildren?: (id: string) => Promise<TreeItem[]>;
}
export declare function TreeView(
  props: TreeViewProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface CarouselProps {
  loop?: boolean;
  autoplay?: number | false;
  slidesPerView?: number;
  orientation?: "horizontal" | "vertical";
}
export declare function Carousel(
  props: CarouselProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface AlertProps {
  variant?:
    | "info"
    | "accent"
    | "success"
    | "warning"
    | "danger" /** sets role="alert"; static alerts have no role */;
  urgent?: boolean;
  title?: React.ReactNode;
  action?: React.ReactNode;
  onDismiss?: () => void;
}
export declare function Alert(
  props: AlertProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface ToastOptions {
  title: string;
  description?: string;
  variant?: "default" | "success" | "warning" | "error" | "info" | "loading";
  action?: {
    label: string;
    onClick: () => void;
  } /** ms; default 5000, or until closed when there is an action and no duration */;
  duration?: number;
  id?: string;
}
export declare const toast: {
  (options: ToastOptions): string;
  success(options: Omit<ToastOptions, "variant">): string;
  error(options: Omit<ToastOptions, "variant">): string;
  warning(options: Omit<ToastOptions, "variant">): string;
  info(options: Omit<ToastOptions, "variant">): string;
  promise<T>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string | ((value: T) => string);
      error: string | ((error: unknown) => string);
    },
  ): Promise<T>;
  dismiss(id?: string): void;
};
/** The region: mount once near the root; toasts raised with toast() appear in it. */
export interface ToasterProps {
  position?: "bottom-right" | "bottom-center" | "top-right";
}
export declare function Toaster(props: ToasterProps & { className?: string }): React.ReactElement;
/** One toast drawn in place (docs, previews, the motion playground); the region uses the same component. */
export interface ToastProps {
  title: string;
  description?: string;
  variant?: ToastOptions["variant"];
  action?: ToastOptions["action"];
}
export declare function Toast(props: ToastProps & { className?: string }): React.ReactElement;
export interface ProgressProps {
  value?: number | null;
  size?: "sm" | "md" | "lg";
  variant?: "bar" | "circular" /** bar split into equal steps (e.g. 4 for a 4-step flow) */;
  segments?: number;
  label?: string;
}
export declare function Progress(
  props: ProgressProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface MeterProps {
  value: number;
  min?: number;
  max?: number;
  low?: number;
  high?: number;
  optimum?: number;
  label?: string;
}
export declare function Meter(
  props: MeterProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface SpinnerProps {
  size?: "sm" | "md" | "lg";
  label?: string /** show the label next to the spinner; otherwise it is visually hidden */;
  showLabel?: boolean /** ms before it appears; default 300 */;
  delay?: number;
}
export declare function Spinner(
  props: SpinnerProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  shape?: "text" | "circle" | "rect";
  lines?: number;
}
export declare function Skeleton(
  props: SkeletonProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface EmptyStateProps {
  icon?: React.ReactNode /** larger art slot: Illustration (04) or KolamPattern (03) */;
  art?: React.ReactNode;
  title: string;
  /** Makes the title a heading of this level; plain text without it */
  headingLevel?: 1 | 2 | 3 | 4;
  description?: React.ReactNode;
  action?: React.ReactNode;
  variant?: "first-use" | "no-results" | "error" | "no-access";
}
export declare function EmptyState(
  props: EmptyStateProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface CardProps {
  /** flat or inset comes from the layout style, never from a prop */ variant?:
    | "default"
    | "interactive";
  selected?: boolean;
  padding?:
    | "sm"
    | "md"
    | "lg" /** the whole card is one link; inner buttons stay separate Tab stops */;
  href?: string;
  render?: React.ReactElement /** Radix variant only */;
  asChild?: boolean;
}
export declare function Card(
  props: CardProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface AccordionProps {
  type: "single" | "multiple";
  value?: string | string[];
  onValueChange?: (value: string | string[]) => void;
  collapsible?: boolean;
}
export declare function Accordion(
  props: AccordionProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface CollapsibleProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}
export declare function Collapsible(
  props: CollapsibleProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface SeparatorProps {
  orientation?: "horizontal" | "vertical";
  decorative?: boolean;
  label?: string;
}
export declare function Separator(
  props: SeparatorProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface AspectRatioProps {
  ratio?: number;
}
export declare function AspectRatio(
  props: AspectRatioProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface ScrollAreaProps {
  orientation?: "vertical" | "horizontal" | "both";
  fade?: boolean;
}
export declare function ScrollArea(
  props: ScrollAreaProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface ResizableProps {
  direction: "horizontal" | "vertical";
  autoSaveId?: string;
}
export declare function Resizable(
  props: ResizableProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface SortableProps {
  items: { id: string }[];
  onReorder: (ids: string[]) => void;
  orientation?: "vertical" | "horizontal" | "grid";
  handle?: boolean;
}
export declare function Sortable(
  props: SortableProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface DirectionProps {
  dir: "ltr" | "rtl";
}
export declare function Direction(
  props: DirectionProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface TypographyProps {
  variant?: "default" | "prose";
}
export declare function Typography(
  props: TypographyProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface CalendarProps {
  mode?: "single" | "range" | "multiple";
  selected?: Temporal.PlainDate | { from: Temporal.PlainDate; to?: Temporal.PlainDate };
  onSelect?: (value: unknown) => void;
  disabled?: (date: Temporal.PlainDate) => boolean;
  months?: 1 | 2;
  weekStartsOn?: 0 | 1 | 6;
}
export declare function Calendar(
  props: CalendarProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface DatePickerProps {
  value?: Temporal.PlainDate | null;
  onValueChange?: (date: Temporal.PlainDate | null) => void;
  presets?: { label: string; value: Temporal.PlainDate }[];
  disabled?: (date: Temporal.PlainDate) => boolean;
}
export declare function DatePicker(
  props: DatePickerProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface DateRangePickerProps {
  value?: { from: Temporal.PlainDate; to: Temporal.PlainDate } | null;
  onValueChange?: (range: { from: Temporal.PlainDate; to: Temporal.PlainDate } | null) => void;
  presets?: { label: string; range: [Temporal.PlainDate, Temporal.PlainDate] }[];
  maxDays?: number /** footer count: "6 days" or "5 nights" */;
  count?: "days" | "nights";
}
export declare function DateRangePicker(
  props: DateRangePickerProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface TimePickerProps {
  value?: Temporal.PlainTime | null;
  onValueChange?: (time: Temporal.PlainTime | null) => void;
  hourCycle?: 12 | 24;
  step?: number;
  variant?: "segments" | "list";
}
export declare function TimePicker(
  props: TimePickerProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface TimeZoneSelectProps {
  value?: string;
  onValueChange?: (zone: string) => void;
  showCurrentTime?: boolean;
}
export declare function TimeZoneSelect(
  props: TimeZoneSelectProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
export interface RecurrenceEditorProps {
  /** RRULE text, e.g. FREQ=WEEKLY;BYDAY=MO;COUNT=10 */ value?: string;
  onValueChange?: (
    rrule: string,
  ) => void /** first occurrence; the summary lists the next dates from here */;
  start: Temporal.PlainDate;
  variant?: "simple" | "advanced";
}
export declare function RecurrenceEditor(
  props: RecurrenceEditorProps & { children?: React.ReactNode; className?: string },
): React.ReactElement;
