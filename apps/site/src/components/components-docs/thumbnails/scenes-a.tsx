import type { ReactNode } from "react";
import {
  AlertIcon,
  anim,
  Bar,
  Box,
  Btn,
  CalendarIcon,
  CheckIcon,
  ChevronDown,
  ChevronRight,
  ClockIcon,
  CloseIcon,
  CopyIcon,
  Dot,
  Field,
  Float,
  Label,
  later,
  MinusIcon,
  Panel,
  PlusIcon,
  Pointer,
  SearchIcon,
  Swap,
  Toggle,
  UploadIcon,
} from "./parts";

/**
 * Thumbnails for buttons, text entry, choices and pickers. Each draws its component near real size,
 * cropped, with real words only on the part the card is about.
 */

const Page = () => (
  <Panel className="start-4 top-4 -end-8 -bottom-8 flex flex-col gap-2 p-3.5">
    <Bar w="w-20" strong />
    <Bar w="w-40" />
    <Bar w="w-32" />
    <Bar w="w-36" />
  </Panel>
);

export const buttonsAndText: Record<string, () => ReactNode> = {
  button: () => (
    <>
      <div className="absolute start-6 top-6 flex flex-col gap-1.5">
        <Bar w="w-24" strong />
        <Bar w="w-36" />
      </div>
      <div className="absolute start-6 top-18 flex gap-2">
        <Btn className={`${anim} thumb-on:scale-95`}>
          <Swap
            a="Publish"
            b={
              <span className="flex items-center gap-1">
                <CheckIcon className="size-3" />
                Published
              </span>
            }
          />
        </Btn>
        <Btn variant="outline">Preview</Btn>
      </div>
      <Pointer className={`${anim} start-26 top-24 thumb-on:-translate-y-0.5`} />
    </>
  ),
  "button-group": () => (
    <div className="absolute start-6 top-14 flex divide-x divide-input overflow-hidden rounded-control border border-input bg-surface text-xs rtl:divide-x-reverse">
      <span className="px-3 py-2">Day</span>
      <span className={`${anim} px-3 py-2 thumb-on:bg-muted`}>Week</span>
      <span className="px-3 py-2">Month</span>
      <span className="flex items-center px-2 py-2 text-muted-foreground">
        <ChevronDown />
      </span>
    </div>
  ),
  toggle: () => (
    <div className="absolute start-6 top-14 flex gap-1 rounded-control border border-border bg-surface p-1">
      {["B", "I", "U"].map((letter, index) => (
        <span
          key={letter}
          className={`${anim} flex size-7 items-center justify-center rounded-badge text-sm ${index === 0 ? "bg-muted font-bold" : ""} ${index === 1 ? "italic thumb-on:bg-muted" : ""} ${index === 2 ? "underline" : ""}`}
        >
          {letter}
        </span>
      ))}
    </div>
  ),
  "toggle-group": () => (
    <div className="absolute start-6 top-14 flex gap-1 rounded-control bg-muted p-1">
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className={`${anim} flex h-7 w-9 flex-col justify-center gap-1 rounded-badge px-2 ${index === 0 ? "bg-surface shadow-segment thumb-on:bg-transparent thumb-on:shadow-none" : ""} ${index === 1 ? "items-center thumb-on:bg-surface thumb-on:shadow-segment" : ""} ${index === 2 ? "items-end" : ""}`}
        >
          <span className="h-0.5 w-5 rounded-full bg-foreground" />
          <span className="h-0.5 w-3 rounded-full bg-foreground" />
          <span className="h-0.5 w-4 rounded-full bg-foreground" />
        </span>
      ))}
    </div>
  ),
  "segmented-control": () => (
    <div className="absolute start-6 top-14 grid grid-cols-3 rounded-control bg-muted p-1 text-xs">
      <span
        className={`${anim} col-start-1 row-start-1 h-7 rounded-badge bg-surface shadow-segment thumb-on:translate-x-full rtl:thumb-on:-translate-x-full`}
      />
      {["Week", "Month", "Year"].map((label, index) => (
        <span
          key={label}
          className="relative row-start-1 flex h-7 items-center justify-center px-4 font-medium"
          style={{ gridColumnStart: index + 1 }}
        >
          {label}
        </span>
      ))}
    </div>
  ),
  "copy-button": () => (
    <div className="absolute inset-x-5 top-14 flex h-9 items-center justify-between gap-2 rounded-control border border-border bg-surface ps-3 pe-1 font-mono text-[0.6875rem]">
      <span className="truncate">npx kolamui add card</span>
      <span
        className={`${anim} flex h-7 items-center gap-1 rounded-badge px-2 text-muted-foreground thumb-on:bg-success-subtle thumb-on:text-success-text`}
      >
        <Swap a={<CopyIcon />} b={<CheckIcon />} />
      </span>
    </div>
  ),
  input: () => (
    <div className="absolute inset-x-6 top-9 flex flex-col gap-1.5">
      <Label>Email</Label>
      <Field className={`${anim} thumb-on:border-accent thumb-on:shadow-focus-halo`}>
        aisha@acme.co
        <span
          className={`${anim} ms-0.5 inline-block h-3.5 w-px bg-foreground align-middle opacity-0 thumb-on:opacity-100`}
        />
      </Field>
      <span className="text-[0.6875rem] text-muted-foreground">We'll never share it.</span>
    </div>
  ),
  label: () => (
    <div className="absolute inset-x-6 top-10 flex flex-col gap-1.5">
      <Label>
        Company name <span className="text-danger-text">*</span>
      </Label>
      <Field className="text-muted-foreground">Acme Inc</Field>
    </div>
  ),
  field: () => (
    <div className="absolute inset-x-6 top-8 flex flex-col gap-1.5">
      <Label>Username</Label>
      <Field className={`${anim} border-danger thumb-on:border-input`}>ai</Field>
      <span className="flex items-center gap-1 text-[0.6875rem]">
        <Swap
          a={
            <span className="flex items-center gap-1 text-danger-text">
              <AlertIcon className="size-3" />
              Use at least 3 characters.
            </span>
          }
          b={
            <span className="flex items-center gap-1 text-success-text">
              <CheckIcon className="size-3" />
              aisha is available.
            </span>
          }
        />
      </span>
    </div>
  ),
  textarea: () => (
    <div className="absolute inset-x-6 top-6 flex flex-col gap-1.5">
      <Label>Message</Label>
      <span
        className={`${anim} flex h-20 flex-col gap-1.5 rounded-control border border-input bg-surface p-2.5 thumb-on:border-accent thumb-on:shadow-focus-halo`}
      >
        <span className="text-xs">Thanks for the quick fix!</span>
        <Bar w="w-40" />
        <Bar w="w-28" />
      </span>
      <span className="self-end text-[0.6875rem] text-muted-foreground tabular-nums">
        <Swap a="86 / 280" b="94 / 280" />
      </span>
    </div>
  ),
  "input-group": () => (
    <div className="absolute inset-x-5 top-12 flex flex-col gap-1.5">
      <Label>Website</Label>
      <span
        className={`${anim} flex h-8 overflow-hidden rounded-control border border-input bg-surface text-xs thumb-on:border-accent thumb-on:shadow-focus-halo`}
      >
        <span className="flex items-center border-input border-e bg-muted px-2 text-muted-foreground">
          https://
        </span>
        <span className="flex flex-1 items-center px-2">acme.co</span>
        <span className="flex items-center border-input border-s px-2 font-medium">Go</span>
      </span>
    </div>
  ),
  "number-field": () => (
    <div className="absolute start-6 top-12 flex flex-col gap-1.5">
      <Label>Seats</Label>
      <span className="flex h-8 items-center overflow-hidden rounded-control border border-input bg-surface text-xs">
        <span className="flex h-full items-center px-2.5 text-muted-foreground">
          <MinusIcon />
        </span>
        <span className="w-10 text-center font-medium tabular-nums">
          <Swap a="3" b="4" />
        </span>
        <span className={`${anim} flex h-full items-center px-2.5 thumb-on:bg-muted`}>
          <PlusIcon />
        </span>
      </span>
    </div>
  ),
  "input-otp": () => (
    <div className="absolute start-5 top-11 flex flex-col gap-2">
      <Label>Verification code</Label>
      <span className="flex gap-1 font-medium text-sm">
        {["4", "8", "1", "5", "2", "9"].map((digit, index) => (
          <span
            key={index}
            className={`${index < 4 ? "" : anim} flex size-7 items-center justify-center rounded-control border border-input bg-surface ${index === 4 ? "border-accent shadow-focus-halo thumb-on:border-input thumb-on:shadow-none" : ""}`}
          >
            {index < 4 ? (
              digit
            ) : (
              <span className={`${later} opacity-0 thumb-on:opacity-100`}>{digit}</span>
            )}
          </span>
        ))}
      </span>
    </div>
  ),
};

export const choicesAndPickers: Record<string, () => ReactNode> = {
  checkbox: () => (
    <div className="absolute start-6 top-9 flex flex-col gap-3 text-xs">
      <span className="flex items-center gap-2">
        <Box checked />
        Email me when someone replies
      </span>
      <span className="flex items-center gap-2">
        <Box ticks />
        Weekly digest
      </span>
      <span className="flex items-center gap-2 text-muted-foreground">
        <Box />
        Product news
      </span>
    </div>
  ),
  "radio-group": () => (
    <div className="absolute start-6 top-9 flex flex-col gap-3 text-xs">
      <Label>Billing</Label>
      <span className="flex items-center gap-2">
        <Dot on drops />
        Monthly
      </span>
      <span className="flex items-center gap-2">
        <Dot picks />
        Yearly{" "}
        <span className="rounded-full bg-accent-subtle px-1.5 text-[0.625rem] text-accent-text">
          Save 20%
        </span>
      </span>
    </div>
  ),
  rating: () => (
    <div className="absolute start-6 top-14 flex flex-col gap-2">
      <span className="font-medium text-xs">Rate this course</span>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <svg
            key={star}
            viewBox="0 0 24 24"
            aria-hidden="true"
            className={`${anim} size-6 fill-current ${
              star <= 3
                ? "text-warning"
                : star === 4
                  ? "text-muted-foreground/40 thumb-on:-translate-y-0.5 thumb-on:text-warning"
                  : "text-muted-foreground/40"
            }`}
          >
            <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9z" />
          </svg>
        ))}
      </div>
    </div>
  ),
  switch: () => (
    <Panel className="start-4 top-5 -end-6">
      <div className="flex items-center justify-between border-border border-b px-3 py-2.5 pe-10">
        <Bar w="w-24" />
        <Toggle on />
      </div>
      <div className="flex items-center justify-between border-border border-b px-3 py-2.5 pe-10">
        <span className="flex flex-col gap-0.5">
          <span className="font-medium text-xs">Weekly digest</span>
          <span className="text-[0.6875rem] text-muted-foreground">Every Monday at 9:00</span>
        </span>
        <Toggle turns />
      </div>
      <div className="flex items-center justify-between px-3 py-2.5 pe-10">
        <Bar w="w-20" />
        <Toggle />
      </div>
    </Panel>
  ),
  slider: () => (
    <div className="absolute inset-x-6 top-10 flex flex-col gap-3">
      <span className="flex justify-between text-xs">
        <span className="font-medium">Radius</span>
        <span className="text-muted-foreground tabular-nums">
          <Swap a="8 px" b="12 px" />
        </span>
      </span>
      <span className="relative flex h-4 items-center">
        <span className="h-1 w-full rounded-full bg-track" />
        <span
          className={`${anim} absolute start-0 h-1 w-2/5 rounded-full bg-foreground thumb-on:w-3/4`}
        />
        <span
          className={`${anim} absolute start-[calc(40%-0.5rem)] size-4 rounded-full border-2 border-foreground bg-surface thumb-on:start-[calc(75%-0.5rem)]`}
        />
      </span>
      <span className="mt-1 flex gap-2">
        <span
          className={`${later} size-8 rounded-md border-2 border-border bg-surface thumb-on:rounded-xl`}
        />
        <span
          className={`${later} h-8 w-14 rounded-md border-2 border-border bg-surface thumb-on:rounded-xl`}
        />
      </span>
    </div>
  ),
  select: () => (
    <>
      <div className="absolute start-6 top-5 flex w-44 flex-col gap-1.5">
        <Label>Workspace</Label>
        <Field end={<ChevronDown className="text-muted-foreground" />}>
          <Swap a="Personal" b="Team" />
        </Field>
      </div>
      <Float
        className={`${anim} start-6 top-[4.75rem] w-44 p-1 text-xs opacity-0 [clip-path:inset(0_0_100%_0)] thumb-on:opacity-100 thumb-on:[clip-path:inset(0_0_0_0)]`}
      >
        <span className="flex h-7 items-center px-2">Personal</span>
        <span className="flex h-7 items-center justify-between rounded-badge bg-muted px-2">
          Team <CheckIcon className="size-3" />
        </span>
        <span className="flex h-7 items-center px-2">Company</span>
      </Float>
    </>
  ),
  "native-select": () => (
    <div className="absolute start-6 top-12 flex w-48 flex-col gap-1.5">
      <Label>Country</Label>
      <Field
        className={`${anim} thumb-on:border-accent thumb-on:shadow-focus-halo`}
        end={
          <span className="flex flex-col text-muted-foreground [&_svg]:size-2.5">
            <ChevronDown className="rotate-180" />
            <ChevronDown />
          </span>
        }
      >
        India
      </Field>
    </div>
  ),
  combobox: () => (
    <>
      <div className="absolute start-6 top-5 w-48">
        <Field icon={<SearchIcon />} className="border-accent shadow-focus-halo">
          <Swap a="fr" b="fram" />
        </Field>
      </div>
      <Float className="start-6 top-15 w-48 p-1 text-xs">
        <span
          className={`${anim} flex h-7 items-center rounded-badge bg-muted px-2 thumb-on:bg-transparent`}
        >
          Framer
        </span>
        <span className={`${anim} flex h-7 items-center rounded-badge px-2 thumb-on:bg-muted`}>
          Framework
        </span>
        <span className="flex h-7 items-center px-2 text-muted-foreground">Freeform</span>
      </Float>
    </>
  ),
  autocomplete: () => (
    <>
      <div className="absolute start-6 top-5 w-48">
        <Field className="border-accent shadow-focus-halo">Kol</Field>
      </div>
      <Float className="start-6 top-15 w-48 p-1 text-xs">
        <span
          className={`${anim} flex h-7 items-center rounded-badge bg-muted px-2 thumb-on:bg-transparent`}
        >
          <b className="font-semibold">Kol</b>kata
        </span>
        <span className={`${anim} flex h-7 items-center rounded-badge px-2 thumb-on:bg-muted`}>
          <b className="font-semibold">Kol</b>hapur
        </span>
        <span className="flex h-7 items-center px-2 text-muted-foreground">
          <b className="font-semibold">Kol</b>lam
        </span>
      </Float>
    </>
  ),
  "tags-input": () => (
    <div className="absolute inset-x-5 top-11 flex flex-col gap-1.5">
      <Label>Topics</Label>
      <span className="flex min-h-9 flex-wrap items-center gap-1 rounded-control border border-accent bg-surface p-1 text-xs shadow-focus-halo">
        {["Design", "Docs"].map((tag) => (
          <span key={tag} className="flex items-center gap-1 rounded-badge bg-muted px-1.5 py-0.5">
            {tag}
            <CloseIcon className="size-2.5 text-muted-foreground" />
          </span>
        ))}
        <span
          className={`${anim} flex scale-75 items-center gap-1 rounded-badge bg-muted px-1.5 py-0.5 opacity-0 thumb-on:scale-100 thumb-on:opacity-100`}
        >
          React
          <CloseIcon className="size-2.5 text-muted-foreground" />
        </span>
      </span>
    </div>
  ),
  "phone-input": () => (
    <div className="absolute inset-x-5 top-12 flex flex-col gap-1.5">
      <Label>Phone</Label>
      <span
        className={`${anim} flex h-8 overflow-hidden rounded-control border border-input bg-surface text-xs thumb-on:border-accent thumb-on:shadow-focus-halo`}
      >
        <span className="flex items-center gap-1 border-input border-e px-2">
          IN +91 <ChevronDown className="size-3 text-muted-foreground" />
        </span>
        <span className="flex items-center px-2 tabular-nums">
          <Swap a="98450 12" b="98450 12345" />
        </span>
      </span>
    </div>
  ),
  "color-picker": () => (
    <>
      <div className="absolute start-6 top-6 w-44">
        <Field icon={<span className="block size-3.5 rounded-xs bg-accent" />}>E0502A</Field>
      </div>
      <Float className="start-6 top-16 w-44 p-2">
        <span className="relative block h-16 overflow-hidden rounded-badge bg-linear-to-r from-surface to-accent">
          <span className="absolute inset-0 bg-linear-to-t from-foreground to-transparent" />
          <span
            className={`${anim} absolute start-[70%] top-[25%] size-3 rounded-full border-2 border-surface shadow-segment thumb-on:start-[55%] thumb-on:top-[40%]`}
          />
        </span>
        <span className="mt-2 block h-2 rounded-full bg-linear-to-r from-danger via-warning to-accent" />
      </Float>
    </>
  ),
  "file-upload": () => (
    <div className="absolute inset-x-5 top-5 flex flex-col gap-2">
      <span
        className={`${anim} flex h-14 flex-col items-center justify-center gap-1 rounded-card border border-input border-dashed bg-surface text-[0.6875rem] text-muted-foreground thumb-on:border-accent thumb-on:bg-accent-subtle`}
      >
        <UploadIcon />
        Drop files or browse
      </span>
      <span className="flex flex-col gap-1.5 rounded-control border border-border bg-surface p-2 text-xs">
        <span className="flex justify-between">
          <span>logo.svg</span>
          <span className="text-muted-foreground tabular-nums">
            <Swap a="64%" b="100%" />
          </span>
        </span>
        <span className="h-1 overflow-hidden rounded-full bg-track">
          <span
            className={`${anim} block h-full w-[64%] rounded-full bg-foreground thumb-on:w-full`}
          />
        </span>
      </span>
    </div>
  ),
  questionnaire: () => (
    <div className="absolute start-5 -end-4 top-5 flex flex-col gap-2 text-xs">
      <span className="font-medium">How did you hear about us?</span>
      {["A friend or colleague", "Search", "Social media"].map((option, index) => (
        <span
          key={option}
          className={`${anim} flex items-center gap-2 rounded-control border bg-surface px-2.5 py-2 ${index === 1 ? "border-input thumb-on:border-foreground" : "border-input"}`}
        >
          <Dot picks={index === 1} />
          {option}
        </span>
      ))}
    </div>
  ),
  calendar: () => (
    <Float className="start-5 top-4 w-52 p-2.5 text-[0.6875rem]">
      <span className="mb-1.5 flex items-center justify-between font-medium">
        November 2026
        <span className="flex gap-1 text-muted-foreground">
          <ChevronRight className="rotate-180 rtl:rotate-0" />
          <ChevronRight />
        </span>
      </span>
      <span className="grid grid-cols-7 gap-y-1 text-center">
        {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
          <span key={index} className="text-muted-foreground">
            {day}
          </span>
        ))}
        {[16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29].map((day) => (
          <span
            key={day}
            className={`${anim} mx-auto flex size-6 items-center justify-center rounded-badge ${day === 18 ? "bg-foreground text-primary-foreground thumb-on:bg-transparent thumb-on:text-foreground" : ""} ${day === 21 ? "thumb-on:bg-foreground thumb-on:text-primary-foreground" : ""} ${day > 20 && day % 7 === 0 ? "" : ""}`}
          >
            {day}
          </span>
        ))}
      </span>
    </Float>
  ),
  "date-picker": () => (
    <>
      <div className="absolute start-5 top-4 w-48">
        <Field icon={<CalendarIcon />}>
          <Swap a="18 Nov 2026" b="21 Nov 2026" />
        </Field>
      </div>
      <Float className="start-5 top-14 w-52 p-2.5 text-[0.6875rem]">
        <span className="grid grid-cols-7 gap-y-1 text-center">
          {[16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29].map((day) => (
            <span
              key={day}
              className={`${anim} mx-auto flex size-6 items-center justify-center rounded-badge ${day === 18 ? "bg-foreground text-primary-foreground thumb-on:bg-transparent thumb-on:text-foreground" : ""} ${day === 21 ? "thumb-on:bg-foreground thumb-on:text-primary-foreground" : ""}`}
            >
              {day}
            </span>
          ))}
        </span>
      </Float>
    </>
  ),
  "date-range-picker": () => (
    <>
      <div className="absolute start-5 top-4 w-52">
        <Field icon={<CalendarIcon />}>
          <Swap a="18 Nov 2026" b="18 – 21 Nov 2026" />
        </Field>
      </div>
      <Float className="start-5 top-14 w-52 p-2.5 text-[0.6875rem]">
        <span className="relative grid grid-cols-7 gap-y-1 text-center">
          <span
            className={`${anim} absolute start-[calc(200%/7)] top-0 h-6 w-0 rounded-badge bg-range thumb-on:w-[calc(400%/7)]`}
          />
          {[16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29].map((day) => (
            <span
              key={day}
              className={`${later} relative mx-auto flex size-6 items-center justify-center rounded-badge ${day === 18 ? "bg-foreground text-primary-foreground" : ""} ${day === 21 ? "thumb-on:bg-foreground thumb-on:text-primary-foreground" : ""}`}
            >
              {day}
            </span>
          ))}
        </span>
      </Float>
    </>
  ),
  "time-picker": () => (
    <>
      <div className="absolute start-5 top-4 w-40">
        <Field icon={<ClockIcon />}>
          <Swap a="09:30" b="10:00" />
        </Field>
      </div>
      <Float className="start-5 top-14 w-40 p-1 text-xs tabular-nums">
        <span className="relative flex flex-col">
          <span
            className={`${anim} absolute inset-x-0 top-7 h-7 rounded-badge bg-muted thumb-on:top-14`}
          />
          {["09:15", "09:30", "10:00", "10:15"].map((time) => (
            <span key={time} className="relative flex h-7 items-center px-2">
              {time}
            </span>
          ))}
        </span>
      </Float>
    </>
  ),
  "time-zone-select": () => (
    <>
      <div className="absolute inset-x-5 top-4">
        <Field icon={<SearchIcon />} className="border-accent shadow-focus-halo">
          kol
        </Field>
      </div>
      <Float className="inset-x-5 top-14 p-1 text-xs">
        <span className="block px-2 py-1 text-[0.625rem] text-muted-foreground">
          Detected from this device
        </span>
        <span
          className={`${anim} flex h-7 items-center justify-between rounded-badge bg-muted px-2 thumb-on:bg-transparent`}
        >
          Kolkata <span className="text-muted-foreground">UTC+5:30</span>
        </span>
        <span
          className={`${anim} flex h-7 items-center justify-between rounded-badge px-2 thumb-on:bg-muted`}
        >
          Kolhapur <span className="text-muted-foreground">UTC+5:30</span>
        </span>
      </Float>
    </>
  ),
  "recurrence-editor": () => (
    <div className="absolute start-5 -end-4 top-6 flex flex-col gap-2.5 text-xs">
      <span className="flex items-center gap-2">
        Repeat every{" "}
        <span className="rounded-control border border-input bg-surface px-2 py-1">1</span>
        <span className="rounded-control border border-input bg-surface px-2 py-1">week</span>
      </span>
      <span className="flex gap-0.5">
        {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
          <span
            key={index}
            className={`${anim} flex size-6 items-center justify-center rounded-full border text-[0.625rem] ${index === 0 || index === 2 ? "border-foreground bg-foreground text-primary-foreground" : "border-input bg-surface"} ${index === 4 ? "thumb-on:border-foreground thumb-on:bg-foreground thumb-on:text-primary-foreground" : ""}`}
          >
            {day}
          </span>
        ))}
      </span>
      <span className="text-muted-foreground">
        <Swap a="Weekly on Mon and Wed" b="Weekly on Mon, Wed and Fri" />
      </span>
    </div>
  ),
};

export { Page };
