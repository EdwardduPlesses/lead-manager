"use client";

import { Combobox } from "frosted-ui";
import { useCallback, useMemo } from "react";
import type { TimezoneOption } from "@/lib/leads/lead-form-presets";

type Props = {
  value: string;
  onValueChange: (ianaZone: string) => void;
  options: TimezoneOption[];
  inputAriaLabelledBy?: string;
};

export function TimezoneSearchCombobox(props: Props) {
  const labelById = useMemo(() => new Map(props.options.map((o) => [o.value, o.label])), [props.options]);

  const ids = useMemo(() => props.options.map((o) => o.value), [props.options]);

  const { contains } = Combobox.useFilter({
    sensitivity: "base",
    usage: "search",
    value: props.value,
  });

  const filter = useCallback(
    (id: string, query: string) => {
      const q = query.trim();
      if (!q) return true;
      return contains(id, q, (item) => `${item} ${labelById.get(item) ?? ""}`);
    },
    [contains, labelById],
  );

  const itemToStringLabel = useCallback((id: string) => labelById.get(id) ?? id, [labelById]);

  return (
    <Combobox.Root
      items={ids}
      value={props.value}
      onValueChange={(v) => {
        if (v != null && typeof v === "string" && v.length > 0) props.onValueChange(v);
      }}
      filter={filter}
      itemToStringLabel={itemToStringLabel}
      autoHighlight
    >
      <Combobox.Status />
      <Combobox.InputRoot className="lead-field w-full" showClear={false}>
        <Combobox.Input
          placeholder="Search city, region, or UTC…"
          aria-labelledby={props.inputAriaLabelledBy}
          autoComplete="off"
        />
      </Combobox.InputRoot>
      <Combobox.Content className="max-h-[min(55vh,280px)] min-w-(--anchor-width)">
        <Combobox.List>
          {(id: string) => (
            <Combobox.Item key={id} value={id}>
              {labelById.get(id) ?? id}
            </Combobox.Item>
          )}
        </Combobox.List>
        <Combobox.Empty>No matching timezone</Combobox.Empty>
      </Combobox.Content>
    </Combobox.Root>
  );
}
