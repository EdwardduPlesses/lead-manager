"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Badge, Button, Card, Heading, Select, Tabs, Text, TextField } from "frosted-ui";
import { useLeadManager } from "@/lib/leads/context";
import type { JsonRecord, Lead, Product, ProductStatus, ProductType } from "@/lib/leads/types";
import { PRODUCT_STATUS_FLOW, PRODUCT_TYPES } from "@/lib/leads/types";

type Step = "definition" | "blueprint" | "content" | "assets" | "export";
type ContentTab = "PDF" | "Notion" | "Prompt Pack";

const STEPS: Array<{ id: Step; label: string }> = [
  { id: "definition", label: "Definition" },
  { id: "blueprint", label: "Blueprint" },
  { id: "content", label: "Content" },
  { id: "assets", label: "Assets" },
  { id: "export", label: "Export" },
];

const EMPTY_JSON = "{}";

export function ProductEngineTab() {
  const lm = useLeadManager();
  const dealCreators = useMemo(
    () => lm.leads.filter((l) => ["deal_accepted", "in_production", "launched", "scaling"].includes(l.status)),
    [lm.leads],
  );
  const creatorOptions = dealCreators.length ? dealCreators : lm.leads;
  const [step, setStep] = useState<Step>("definition");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [creatorId, setCreatorId] = useState("");
  const [productType, setProductType] = useState<ProductType>("PDF");
  const [productName, setProductName] = useState("");
  const [audience, setAudience] = useState("");
  const [painPoints, setPainPoints] = useState("");
  const [contentStyle, setContentStyle] = useState("");
  const [monetizationLevel, setMonetizationLevel] = useState("");
  const [desiredOutcome, setDesiredOutcome] = useState("");
  const [priceRange, setPriceRange] = useState("");
  const [corePromise, setCorePromise] = useState("");
  const [transformation, setTransformation] = useState("");
  const [pricing, setPricing] = useState("");
  const [blueprintText, setBlueprintText] = useState(EMPTY_JSON);
  const [contentText, setContentText] = useState(EMPTY_JSON);
  const [assetsText, setAssetsText] = useState(EMPTY_JSON);
  const [contentTab, setContentTab] = useState<ContentTab>("PDF");
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  const effectiveCreatorId = creatorId || creatorOptions[0]?.id || "";
  const selectedProduct = lm.products.find((p) => p.id === selectedProductId) ?? null;
  const selectedCreator = lm.leads.find((l) => l.id === effectiveCreatorId) ?? null;
  const linkedProducts = effectiveCreatorId ? lm.products.filter((p) => p.creatorId === effectiveCreatorId) : lm.products;

  function applyProduct(product: Product) {
    const definition = readDefinition(product);
    setCreatorId(product.creatorId);
    setProductType(product.type);
    setProductName(product.name);
    setAudience(product.audience);
    setPainPoints(stringValue(definition.painPoints));
    setContentStyle(stringValue(definition.contentStyle));
    setMonetizationLevel(stringValue(definition.monetizationLevel));
    setDesiredOutcome(stringValue(definition.desiredOutcome));
    setPriceRange(stringValue(definition.priceRange));
    setCorePromise(product.corePromise);
    setTransformation(product.transformation);
    setPricing(product.pricing);
    setBlueprintText(JSON.stringify(product.blueprintJson ?? {}, null, 2));
    setContentText(JSON.stringify(product.contentJson ?? {}, null, 2));
    setAssetsText(JSON.stringify(product.assetsJson ?? {}, null, 2));
  }

  async function saveDefinition(): Promise<Product | null> {
    setError("");
    if (!selectedCreator) {
      setError("Choose a creator before saving a product.");
      return null;
    }
    const definition = definitionJson();
    const patch = {
      creatorId: selectedCreator.id,
      name: productName.trim() || `${selectedCreator.name} Product`,
      type: productType,
      audience: audience.trim(),
      corePromise: corePromise.trim(),
      transformation: transformation.trim(),
      pricing: pricing.trim() || priceRange.trim(),
      contentJson: {
        ...(safeParse(contentText) ?? {}),
        definition,
      },
    };
    if (selectedProduct) {
      await lm.updateProduct(selectedProduct.id, patch);
      return { ...selectedProduct, ...patch };
    }
    const created = await lm.addProduct({
      ...patch,
      status: "Idea",
      blueprintJson: {},
      assetsJson: {},
    });
    setSelectedProductId(created.id);
    return created;
  }

  async function generateSuggestion() {
    setLoading("idea");
    setError("");
    try {
      const result = await callAi("/api/ai/product-idea", {
        creator: selectedCreator,
        audience,
        painPoints,
        contentStyle,
        monetizationLevel,
        productType,
        desiredOutcome,
        priceRange,
      });
      setProductName(stringValue(result.name) || productName);
      setAudience(stringValue(result.audience) || audience);
      setCorePromise(stringValue(result.corePromise) || corePromise);
      setTransformation(stringValue(result.transformation) || transformation);
      setPricing(stringValue(result.pricing) || pricing);
      setContentText(JSON.stringify({ ...(safeParse(contentText) ?? {}), definition: definitionJson(), idea: result }, null, 2));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(null);
    }
  }

  async function generateBlueprint() {
    const product = await saveDefinition();
    if (!product) return;
    setLoading("blueprint");
    setError("");
    try {
      const result = await callAi("/api/ai/blueprint", {
        creator: selectedCreator,
        product,
        definition: definitionJson(),
      });
      await lm.updateProduct(product.id, {
        name: stringValue(result.productName) || product.name,
        corePromise: stringValue(result.corePromise) || product.corePromise,
        transformation: stringValue(result.transformation) || product.transformation,
        pricing: stringValue(result.pricingSuggestion) || product.pricing,
        blueprintJson: result,
        status: "Blueprint",
      });
      setBlueprintText(JSON.stringify(result, null, 2));
      setStep("blueprint");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(null);
    }
  }

  async function saveBlueprint(status: ProductStatus = "Blueprint") {
    if (!selectedProduct) return;
    const json = safeParse(blueprintText);
    if (!json) {
      setError("Blueprint JSON is not valid.");
      return;
    }
    await lm.updateProduct(selectedProduct.id, { blueprintJson: json, status });
  }

  async function generateContent() {
    const product = selectedProduct ?? (await saveDefinition());
    if (!product) return;
    setLoading("content");
    setError("");
    try {
      const result = await callAi("/api/ai/content", {
        creator: selectedCreator,
        product,
        contentType: contentTab,
      });
      const key = contentKey(contentTab);
      const next = { ...(safeParse(contentText) ?? {}), [key]: result };
      await lm.updateProduct(product.id, { contentJson: next, status: "Draft" });
      setContentText(JSON.stringify(next, null, 2));
      setStep("content");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(null);
    }
  }

  async function saveContent(status: ProductStatus = "Draft") {
    if (!selectedProduct) return;
    const json = safeParse(contentText);
    if (!json) {
      setError("Content JSON is not valid.");
      return;
    }
    await lm.updateProduct(selectedProduct.id, { contentJson: json, status });
  }

  async function generateAssets() {
    const product = selectedProduct ?? (await saveDefinition());
    if (!product) return;
    setLoading("assets");
    setError("");
    try {
      const result = await callAi("/api/ai/assets", { creator: selectedCreator, product });
      await lm.updateProduct(product.id, { assetsJson: result, status: "Review" });
      setAssetsText(JSON.stringify(result, null, 2));
      setStep("assets");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(null);
    }
  }

  async function saveAssets(status: ProductStatus = "Review") {
    if (!selectedProduct) return;
    const json = safeParse(assetsText);
    if (!json) {
      setError("Assets JSON is not valid.");
      return;
    }
    await lm.updateProduct(selectedProduct.id, { assetsJson: json, status });
  }

  function definitionJson(): JsonRecord {
    return {
      painPoints,
      contentStyle,
      monetizationLevel,
      desiredOutcome,
      priceRange,
      updatedAt: new Date().toISOString(),
    };
  }

  const productForExport = selectedProduct
    ? {
        ...selectedProduct,
        blueprintJson: safeParse(blueprintText) ?? selectedProduct.blueprintJson,
        contentJson: safeParse(contentText) ?? selectedProduct.contentJson,
        assetsJson: safeParse(assetsText) ?? selectedProduct.assetsJson,
      }
    : null;

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-xl border border-gold-primary/15 bg-black/25 px-4 py-3">
        <Text size="2" color="gray" className="leading-snug">
          This tool assists in creator collaboration and product building. Always validate outputs and avoid spam or misuse.
        </Text>
      </section>

      <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
        <Card size="2" variant="surface" className="lead-card-surface border border-gold-primary/10">
          <Heading size="3" className="mb-3 text-foreground">
            Product Engine
          </Heading>
          <div className="flex flex-col gap-3">
            <FieldLabel label="Creator" />
            <Select.Root
              value={effectiveCreatorId}
              onValueChange={(v) => {
                setCreatorId(v ?? "");
                setSelectedProductId("");
              }}
            >
              <Select.Trigger className="w-full" />
              <Select.Content>
                {creatorOptions.map((creator) => (
                  <Select.Item key={creator.id} value={creator.id}>
                    {creator.name}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Root>

            <FieldLabel label="Product" />
            <Select.Root
              value={selectedProductId || "new"}
              onValueChange={(v) => {
                if (v === "new" || !v) {
                  setSelectedProductId("");
                  return;
                }
                const product = lm.products.find((p) => p.id === v);
                setSelectedProductId(v);
                if (product) applyProduct(product);
              }}
            >
              <Select.Trigger className="w-full" />
              <Select.Content>
                <Select.Item value="new">New product</Select.Item>
                {linkedProducts.map((product) => (
                  <Select.Item key={product.id} value={product.id}>
                    {product.name}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Root>

            <div className="mt-2 flex flex-col gap-2">
              {STEPS.map((s, index) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition ${
                    step === s.id
                      ? "border-gold-primary/50 bg-gold-primary/12 text-gold-bright"
                      : "border-white/10 bg-black/20 text-foreground hover:border-gold-primary/25"
                  }`}
                >
                  <span>{s.label}</span>
                  <span className="text-xs text-gray-500">{index + 1}</span>
                </button>
              ))}
            </div>

            {selectedProduct ? (
              <div className="mt-2 flex flex-col gap-3">
                <div className="flex flex-wrap gap-2">
                  <Badge color="gold">{selectedProduct.status}</Badge>
                  <Badge color="gray">{selectedProduct.type}</Badge>
                </div>
                <div>
                  <FieldLabel label="Status note" />
                  <textarea
                    value={selectedProduct.statusNotes?.[selectedProduct.status] ?? ""}
                    onChange={(e) =>
                      void lm.updateProduct(selectedProduct.id, {
                        statusNotes: {
                          ...selectedProduct.statusNotes,
                          [selectedProduct.status]: e.target.value,
                        },
                      })
                    }
                    className="min-h-20 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-foreground outline-none focus:border-gold-primary/40"
                  />
                </div>
                {selectedProduct.revisionHistory.length ? (
                  <div>
                    <Text size="2" weight="medium" className="mb-2 block text-foreground/80">
                      Revisions
                    </Text>
                    <ul className="flex max-h-28 flex-col gap-1 overflow-y-auto text-xs text-gray-400">
                      {selectedProduct.revisionHistory.slice(-4).map((revision) => (
                        <li key={revision.id}>
                          {revision.status} · {new Date(revision.createdAt).toLocaleDateString()}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </Card>

        <Card size="3" variant="surface" className="lead-card-surface min-w-0 border border-gold-primary/10">
          {error ? (
            <div className="mb-4 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2">
              <Text size="2" className="text-red-100">
                {error}
              </Text>
            </div>
          ) : null}

          {step === "definition" ? (
            <DefinitionStep
              productName={productName}
              setProductName={setProductName}
              productType={productType}
              setProductType={setProductType}
              audience={audience}
              setAudience={setAudience}
              painPoints={painPoints}
              setPainPoints={setPainPoints}
              contentStyle={contentStyle}
              setContentStyle={setContentStyle}
              monetizationLevel={monetizationLevel}
              setMonetizationLevel={setMonetizationLevel}
              desiredOutcome={desiredOutcome}
              setDesiredOutcome={setDesiredOutcome}
              priceRange={priceRange}
              setPriceRange={setPriceRange}
              corePromise={corePromise}
              setCorePromise={setCorePromise}
              transformation={transformation}
              setTransformation={setTransformation}
              pricing={pricing}
              setPricing={setPricing}
              loading={loading}
              onGenerate={generateSuggestion}
              onSave={() => void saveDefinition()}
              onNext={() => void generateBlueprint()}
            />
          ) : null}

          {step === "blueprint" ? (
            <JsonStep
              title="Blueprint"
              description="Product name, promise, sections, deliverables, and pricing."
              value={blueprintText}
              onChange={setBlueprintText}
              loading={loading === "blueprint"}
              generateLabel="Generate blueprint"
              onGenerate={generateBlueprint}
              onSave={() => void saveBlueprint()}
              extra={
                <StatusControls
                  product={selectedProduct}
                  onStatus={(status) => void saveBlueprint(status)}
                />
              }
            />
          ) : null}

          {step === "content" ? (
            <div className="flex flex-col gap-4">
              <StepHeader title="Content Builder" description="Editable structured content for PDF, Notion, and prompt pack products." />
              <Tabs.Root value={contentTab} onValueChange={(v) => setContentTab(v as ContentTab)}>
                <Tabs.List size="2" className="mb-3">
                  <Tabs.Trigger value="PDF">PDF / Guide</Tabs.Trigger>
                  <Tabs.Trigger value="Notion">Notion Template</Tabs.Trigger>
                  <Tabs.Trigger value="Prompt Pack">Prompt Pack</Tabs.Trigger>
                </Tabs.List>
              </Tabs.Root>
              <JsonEditor value={contentText} onChange={setContentText} />
              <div className="flex flex-wrap justify-between gap-2">
                <Button type="button" color="gold" onClick={() => void generateContent()} disabled={loading === "content"}>
                  {loading === "content" ? "Generating..." : `Generate ${contentTab}`}
                </Button>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="soft" color="gray" onClick={() => void saveContent()}>
                    Save content
                  </Button>
                  <StatusControls product={selectedProduct} onStatus={(status) => void saveContent(status)} compact />
                </div>
              </div>
            </div>
          ) : null}

          {step === "assets" ? (
            <JsonStep
              title="Asset Generator"
              description="Prompts and copy only. Visuals stay black, gold, minimal, high contrast, and premium."
              value={assetsText}
              onChange={setAssetsText}
              loading={loading === "assets"}
              generateLabel="Generate asset prompts"
              onGenerate={generateAssets}
              onSave={() => void saveAssets()}
              extra={<StatusControls product={selectedProduct} onStatus={(status) => void saveAssets(status)} />}
            />
          ) : null}

          {step === "export" ? (
            <ExportStep product={productForExport} creator={selectedCreator} />
          ) : null}
        </Card>
      </div>
    </div>
  );
}

function DefinitionStep(props: {
  productName: string;
  setProductName: (v: string) => void;
  productType: ProductType;
  setProductType: (v: ProductType) => void;
  audience: string;
  setAudience: (v: string) => void;
  painPoints: string;
  setPainPoints: (v: string) => void;
  contentStyle: string;
  setContentStyle: (v: string) => void;
  monetizationLevel: string;
  setMonetizationLevel: (v: string) => void;
  desiredOutcome: string;
  setDesiredOutcome: (v: string) => void;
  priceRange: string;
  setPriceRange: (v: string) => void;
  corePromise: string;
  setCorePromise: (v: string) => void;
  transformation: string;
  setTransformation: (v: string) => void;
  pricing: string;
  setPricing: (v: string) => void;
  loading: string | null;
  onGenerate: () => void;
  onSave: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <StepHeader title="Product Definition" description="Define one clear problem, buyer, outcome, and product format." />
      <div className="grid gap-4 md:grid-cols-2">
        <TextInput label="Product name" value={props.productName} onChange={props.setProductName} placeholder="Creator Launch Kit" />
        <div>
          <FieldLabel label="Product type" />
          <Select.Root value={props.productType} onValueChange={(v) => props.setProductType((v as ProductType) ?? "PDF")}>
            <Select.Trigger className="w-full" />
            <Select.Content>
              {PRODUCT_TYPES.map((type) => (
                <Select.Item key={type} value={type}>
                  {type}
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
        </div>
        <TextInput label="Audience description" value={props.audience} onChange={props.setAudience} placeholder="New fitness creators..." />
        <TextInput label="Pain points" value={props.painPoints} onChange={props.setPainPoints} placeholder="Inconsistent content, unclear offers..." />
        <TextInput label="Content style" value={props.contentStyle} onChange={props.setContentStyle} placeholder="Direct, tactical, premium" />
        <TextInput label="Monetization level" value={props.monetizationLevel} onChange={props.setMonetizationLevel} placeholder="Beginner, mid, advanced" />
        <TextInput label="Desired outcome" value={props.desiredOutcome} onChange={props.setDesiredOutcome} placeholder="Launch a first paid product" />
        <TextInput label="Price range" value={props.priceRange} onChange={props.setPriceRange} placeholder="$19-$49" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <TextArea label="Core promise" value={props.corePromise} onChange={props.setCorePromise} />
        <TextArea label="Transformation" value={props.transformation} onChange={props.setTransformation} />
        <TextArea label="Pricing" value={props.pricing} onChange={props.setPricing} />
      </div>
      <div className="flex flex-wrap justify-between gap-2">
        <Button type="button" color="gold" onClick={props.onGenerate} disabled={props.loading === "idea"}>
          {props.loading === "idea" ? "Generating..." : "Generate suggestion"}
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="soft" color="gray" onClick={props.onSave}>
            Save progress
          </Button>
          <Button type="button" color="gold" variant="soft" onClick={props.onNext}>
            Generate blueprint
          </Button>
        </div>
      </div>
    </div>
  );
}

function JsonStep(props: {
  title: string;
  description: string;
  value: string;
  onChange: (v: string) => void;
  loading: boolean;
  generateLabel: string;
  onGenerate: () => void;
  onSave: () => void;
  extra?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4">
      <StepHeader title={props.title} description={props.description} />
      <JsonEditor value={props.value} onChange={props.onChange} />
      <div className="flex flex-wrap justify-between gap-2">
        <Button type="button" color="gold" onClick={props.onGenerate} disabled={props.loading}>
          {props.loading ? "Generating..." : props.generateLabel}
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="soft" color="gray" onClick={props.onSave}>
            Save progress
          </Button>
          {props.extra}
        </div>
      </div>
    </div>
  );
}

function StatusControls(props: {
  product: Product | null;
  onStatus: (status: ProductStatus) => void;
  compact?: boolean;
}) {
  if (!props.product) return null;
  return (
    <Select.Root value={props.product.status} onValueChange={(v) => props.onStatus((v as ProductStatus) ?? props.product!.status)}>
      <Select.Trigger className={props.compact ? "min-w-32" : "min-w-40"} />
      <Select.Content>
        {PRODUCT_STATUS_FLOW.map((status) => (
          <Select.Item key={status} value={status}>
            {status}
          </Select.Item>
        ))}
      </Select.Content>
    </Select.Root>
  );
}

function ExportStep(props: { product: Product | null; creator: Lead | null }) {
  const bundle = props.product ? buildBundle(props.product, props.creator) : "";
  if (!props.product) {
    return (
      <div className="flex flex-col gap-3">
        <StepHeader title="Export" description="Create or choose a product before exporting." />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <StepHeader title="Export" description="Copy structures, prompts, or download a simple text bundle." />
      <div className="grid gap-3 sm:grid-cols-2">
        <Button type="button" color="gold" onClick={() => printProduct(props.product!, props.creator)}>
          Export PDF
        </Button>
        <Button type="button" variant="soft" color="gold" onClick={() => void copyText(JSON.stringify(props.product!.contentJson, null, 2))}>
          Copy Notion structure
        </Button>
        <Button type="button" variant="soft" color="gold" onClick={() => void copyText(JSON.stringify(props.product!.assetsJson, null, 2))}>
          Copy prompts
        </Button>
        <Button type="button" variant="soft" color="gray" onClick={() => downloadText(`${props.product!.name || "foundra-product"}.txt`, bundle)}>
          Download text bundle
        </Button>
      </div>
      <textarea
        readOnly
        value={bundle}
        className="min-h-96 w-full rounded-xl border border-white/10 bg-black/25 px-3 py-3 font-mono text-xs text-foreground outline-none"
      />
    </div>
  );
}

function StepHeader(props: { title: string; description: string }) {
  return (
    <div>
      <Heading size="4" className="text-foreground">
        {props.title}
      </Heading>
      <Text size="2" color="gray" className="mt-1 block leading-snug">
        {props.description}
      </Text>
    </div>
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

function TextArea(props: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <FieldLabel label={props.label} />
      <textarea
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className="min-h-28 w-full rounded-xl border border-white/10 bg-transparent px-3 py-2 text-sm text-foreground outline-none placeholder:text-gray-500 focus:border-gold-primary/40"
      />
    </div>
  );
}

function JsonEditor(props: { value: string; onChange: (v: string) => void }) {
  return (
    <textarea
      value={props.value}
      onChange={(e) => props.onChange(e.target.value)}
      spellCheck={false}
      className="min-h-[28rem] w-full rounded-xl border border-white/10 bg-black/25 px-3 py-3 font-mono text-xs leading-5 text-foreground outline-none focus:border-gold-primary/40"
    />
  );
}

function FieldLabel(props: { label: string }) {
  return (
    <Text size="2" weight="medium" className="mb-2 block text-foreground/80">
      {props.label}
    </Text>
  );
}

async function callAi(path: string, payload: unknown): Promise<JsonRecord> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? res.statusText);
  return data.result as JsonRecord;
}

function safeParse(text: string): JsonRecord | null {
  try {
    const parsed = JSON.parse(text) as JsonRecord;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function readDefinition(product: Product): JsonRecord {
  const definition = product.contentJson.definition;
  return definition && typeof definition === "object" && !Array.isArray(definition) ? (definition as JsonRecord) : {};
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function contentKey(tab: ContentTab) {
  if (tab === "PDF") return "pdf";
  if (tab === "Notion") return "notion";
  return "promptPack";
}

function errorMessage(e: unknown) {
  return e instanceof Error ? e.message : String(e);
}

async function copyText(text: string) {
  await navigator.clipboard.writeText(text);
}

function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.replace(/[^\w.-]+/g, "-").toLowerCase();
  a.click();
  URL.revokeObjectURL(url);
}

function buildBundle(product: Product, creator: Lead | null) {
  return [
    `Foundra Product Bundle`,
    `Creator: ${creator?.name ?? "Unassigned"}`,
    `Product: ${product.name}`,
    `Type: ${product.type}`,
    `Status: ${product.status}`,
    "",
    "Definition",
    JSON.stringify(readDefinition(product), null, 2),
    "",
    "Blueprint",
    JSON.stringify(product.blueprintJson, null, 2),
    "",
    "Content",
    JSON.stringify(product.contentJson, null, 2),
    "",
    "Assets",
    JSON.stringify(product.assetsJson, null, 2),
  ].join("\n");
}

function printProduct(product: Product, creator: Lead | null) {
  const win = window.open("", "_blank");
  if (!win) return;
  const safe = escapeHtml(buildBundle(product, creator)).replace(/\n/g, "<br />");
  win.document.write(`
    <html>
      <head>
        <title>${escapeHtml(product.name)}</title>
        <style>
          body { font-family: Arial, sans-serif; background: #fff; color: #111; padding: 32px; line-height: 1.5; }
          h1 { margin-bottom: 4px; }
          .brand { color: #8a6a00; font-weight: 700; }
          .bundle { white-space: normal; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="brand">Foundra</div>
        <h1>${escapeHtml(product.name)}</h1>
        <div class="bundle">${safe}</div>
      </body>
    </html>
  `);
  win.document.close();
  win.focus();
  win.print();
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
