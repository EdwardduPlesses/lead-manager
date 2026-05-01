"use client";

import { CalendarDate, parseDate } from "@internationalized/date";
import { Button, DatePicker, Text } from "frosted-ui";
import type { ReactNode } from "react";
import { useId } from "react";

function isoToCalendarDate(iso: string): CalendarDate | null {
  const s = iso.trim();
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  try {
    return parseDate(s);
  } catch {
    return null;
  }
}

type LeadDatePickerProps = {
  label: ReactNode;
  optionalSuffix?: ReactNode;
  value: string;
  onChange: (isoDate: string) => void;
  allowClear?: boolean;
  ariaLabel?: string;
  className?: string;
};

export function LeadDatePicker(props: LeadDatePickerProps) {
  const cal = isoToCalendarDate(props.value);
  const labelId = useId();
  const ariaLabelOverride = props.ariaLabel?.trim();

  const pickerA11y = ariaLabelOverride
    ? ({ "aria-label": ariaLabelOverride } as const)
    : ({ "aria-labelledby": labelId } as const);

  return (
    <div className={props.className}>
      <Text id={ariaLabelOverride ? undefined : labelId} size="2" weight="medium" className="mb-2 block text-foreground/80">
        {props.label}
        {props.optionalSuffix ? (
          <span className="font-normal text-gray-500"> {props.optionalSuffix}</span>
        ) : null}
      </Text>
      <div className="flex w-full min-w-0 items-center gap-2">
        <DatePicker
          {...pickerA11y}
          className="lead-date-picker-root"
          color="gold"
          size="3"
          value={cal}
          onChange={(v) => props.onChange(v ? v.toString() : "")}
        />
        {props.allowClear && props.value.trim() !== "" ? (
          <Button
            type="button"
            variant="ghost"
            color="gray"
            size="2"
            className="shrink-0"
            onClick={() => props.onChange("")}
          >
            Clear
          </Button>
        ) : null}
      </div>
    </div>
  );
}
