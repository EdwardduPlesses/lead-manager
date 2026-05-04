"use client";

import { useMemo, useState } from "react";
import { Badge, Button, Card, Heading, Select, Text, TextField } from "frosted-ui";
import { useLeadManager } from "@/lib/leads/context";

export function RevenueTab() {
  const lm = useLeadManager();
  const [productId, setProductId] = useState(lm.products[0]?.id ?? "");
  const [price, setPrice] = useState("");
  const [unitsSold, setUnitsSold] = useState("");
  const [yourCut, setYourCut] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const totalRevenue = lm.productRevenue.reduce((sum, row) => sum + row.revenue, 0);
  const totalCut = lm.productRevenue.reduce((sum, row) => sum + row.yourCut, 0);

  const topProducts = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of lm.productRevenue) map.set(row.productId, (map.get(row.productId) ?? 0) + row.revenue);
    return [...map.entries()]
      .map(([id, revenue]) => ({ product: lm.products.find((p) => p.id === id), revenue }))
      .filter((row) => row.product)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [lm.productRevenue, lm.products]);

  const topCreators = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of lm.productRevenue) map.set(row.creatorName, (map.get(row.creatorName) ?? 0) + row.revenue);
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [lm.productRevenue]);

  async function addRevenue() {
    const product = lm.products.find((p) => p.id === productId);
    if (!product) return;
    const creator = lm.leads.find((l) => l.id === product.creatorId);
    const numericPrice = Number(price) || 0;
    const numericUnits = Number(unitsSold) || 0;
    await lm.addProductRevenue({
      productId: product.id,
      creatorName: creator?.name ?? "",
      price: numericPrice,
      unitsSold: numericUnits,
      yourCut: Number(yourCut) || 0,
      date,
    });
    setUnitsSold("");
    setYourCut("");
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <MetricCard label="Total revenue" value={currency(totalRevenue)} />
        <MetricCard label="Your cut" value={currency(totalCut)} />
        <MetricCard label="Tracked sales" value={String(lm.productRevenue.reduce((sum, row) => sum + row.unitsSold, 0))} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <Card size="3" variant="surface" className="lead-card-surface border border-gold-primary/10">
          <Heading size="4" className="mb-4 text-foreground">
            Revenue
          </Heading>
          {lm.productRevenue.length === 0 ? (
            <Text color="gray">No revenue tracked yet.</Text>
          ) : (
            <ul className="flex flex-col gap-2">
              {lm.productRevenue.map((row) => {
                const product = lm.products.find((p) => p.id === row.productId);
                return (
                  <li key={row.id} className="rounded-lg border border-white/10 bg-black/20 px-3 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <Text weight="medium" className="truncate text-foreground">
                          {product?.name ?? "Product"}
                        </Text>
                        <Text size="2" color="gray" className="block">
                          {row.creatorName || "Creator"} · {row.date}
                        </Text>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge color="gold">{currency(row.revenue)}</Badge>
                        <Badge color="gray">{row.unitsSold} sold</Badge>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="flex flex-col gap-4">
          <Card size="2" variant="surface" className="lead-card-surface border border-gold-primary/10">
            <Heading size="3" className="mb-3 text-foreground">
              Add sale
            </Heading>
            <div className="flex flex-col gap-3">
              <FieldLabel label="Product" />
              <Select.Root value={productId} onValueChange={(v) => setProductId(v ?? "")}>
                <Select.Trigger className="w-full" />
                <Select.Content>
                  {lm.products.map((product) => (
                    <Select.Item key={product.id} value={product.id}>
                      {product.name}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select.Root>
              <TextInput label="Price" value={price} onChange={setPrice} placeholder="29" />
              <TextInput label="Units sold" value={unitsSold} onChange={setUnitsSold} placeholder="10" />
              <TextInput label="Your cut" value={yourCut} onChange={setYourCut} placeholder="145" />
              <TextInput label="Date" value={date} onChange={setDate} placeholder="2026-05-04" />
              <Button type="button" color="gold" onClick={() => void addRevenue()} disabled={!productId}>
                Save revenue
              </Button>
            </div>
          </Card>

          <Card size="2" variant="surface" className="lead-card-surface border border-gold-primary/10">
            <Heading size="3" className="mb-3 text-foreground">
              Top products
            </Heading>
            <RankList rows={topProducts.map((row) => [row.product!.name, row.revenue])} />
          </Card>

          <Card size="2" variant="surface" className="lead-card-surface border border-gold-primary/10">
            <Heading size="3" className="mb-3 text-foreground">
              Top creators
            </Heading>
            <RankList rows={topCreators} />
          </Card>
        </div>
      </div>
    </div>
  );
}

function MetricCard(props: { label: string; value: string }) {
  return (
    <Card size="2" variant="surface" className="lead-card-surface border border-gold-primary/10">
      <Text size="2" color="gray" className="block">
        {props.label}
      </Text>
      <Text size="6" weight="bold" className="text-gold-primary">
        {props.value}
      </Text>
    </Card>
  );
}

function RankList(props: { rows: Array<[string, number]> }) {
  if (props.rows.length === 0) return <Text color="gray">No data yet.</Text>;
  return (
    <ol className="flex flex-col gap-2">
      {props.rows.map(([name, value]) => (
        <li key={name} className="flex items-center justify-between gap-2 text-sm">
          <span className="min-w-0 truncate text-foreground">{name}</span>
          <span className="shrink-0 text-gold-bright">{currency(value)}</span>
        </li>
      ))}
    </ol>
  );
}

function TextInput(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <FieldLabel label={props.label} />
      <TextField.Root className="lead-field w-full">
        <TextField.Input value={props.value} onChange={(e) => props.onChange(e.target.value)} placeholder={props.placeholder} />
      </TextField.Root>
    </div>
  );
}

function FieldLabel(props: { label: string }) {
  return (
    <Text size="2" weight="medium" className="mb-2 block text-foreground/80">
      {props.label}
    </Text>
  );
}

function currency(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}
