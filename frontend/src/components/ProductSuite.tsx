import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Code2,
  Crown,
  Download,
  Eye,
  FileSpreadsheet,
  Gem,
  Globe,
  LayoutTemplate,
  Loader2,
  Package,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  TrendingUp,
} from "lucide-react";
import { api, downloadTextFile } from "../api";
import type { DigitalProductRecord, ProductType, StoreAnalysisResponse } from "../types";
import { PageHeroCard } from "./PageHeroCard";
import { SectionFlowBar, SectionNavFooter, type FlowSection } from "./SectionFlowBar";
import { TriColorKpiStrip } from "./TriColorKpiStrip";

type ProductTabId = "builder" | "funnel";

interface ProductSuiteProps {
  activeSection?: string;
  onSectionChange?: (sec: string) => void;
}

const PRODUCT_TYPES: Array<{
  type: ProductType;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { type: "ebook", label: "eBook Guide", icon: BookOpen },
  { type: "planner", label: "Interactive Planner", icon: LayoutTemplate },
  { type: "spreadsheet", label: "CSV / Tracker", icon: FileSpreadsheet },
  { type: "landing_page", label: "Landing Page", icon: Globe },
];

export const ProductSuite: React.FC<ProductSuiteProps> = ({
  activeSection,
  onSectionChange,
}) => {
  const [localTab, setLocalTab] = useState<ProductTabId>("builder");
  const activeTab = (activeSection as ProductTabId | undefined) ?? localTab;
  const setActiveTab = (next: ProductTabId) => {
    setLocalTab(next);
    onSectionChange?.(next);
  };
  const [products, setProducts] = useState<DigitalProductRecord[]>([]);
  const [activeProduct, setActiveProduct] = useState<DigitalProductRecord | null>(null);
  const [previewMode, setPreviewMode] = useState<"html" | "raw">("html");

  // Builder form
  const [productType, setProductType] = useState<ProductType>("ebook");
  const [niche, setNiche] = useState("AI Productivity & Focus Systems");
  const [title, setTitle] = useState("The Solo AI Operator Playbook");
  const [targetAudience, setTargetAudience] = useState("Solo creators & knowledge workers");
  const [priceUsd, setPriceUsd] = useState(29);
  const [creating, setCreating] = useState(false);

  // Store Analyzer
  const [storeInput, setStoreInput] = useState("gumroad.com/l/focus-system");
  const [storeNiche, setStoreNiche] = useState("Productivity Planners");
  const [analyzingStore, setAnalyzingStore] = useState(false);
  const [storeAnalysis, setStoreAnalysis] = useState<StoreAnalysisResponse | null>(null);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .listProducts()
      .then((list) => {
        if (cancelled) return;
        setProducts(list);
        if (list.length > 0) setActiveProduct(list[0]);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load digital products.");
        }
      });

    setAnalyzingStore(true);
    api
      .analyzeStore("gumroad.com/l/focus-system", "Productivity Planners")
      .then((res) => {
        if (!cancelled) setStoreAnalysis(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Store analysis failed.");
        }
      })
      .finally(() => {
        if (!cancelled) setAnalyzingStore(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !niche.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const created = await api.createProduct({
        product_type: productType,
        niche: niche.trim(),
        title: title.trim(),
        target_audience: targetAudience.trim() || "Solo creators and working professionals",
        price_usd: priceUsd,
      });
      setProducts((prev) => [created, ...prev]);
      setActiveProduct(created);
      setPreviewMode("html");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate product.");
    } finally {
      setCreating(false);
    }
  };

  const handleAnalyzeStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeInput.trim()) return;
    setAnalyzingStore(true);
    setError(null);
    try {
      const res = await api.analyzeStore(storeInput.trim(), storeNiche.trim());
      setStoreAnalysis(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Store analysis failed.");
    } finally {
      setAnalyzingStore(false);
    }
  };

  const productSections: FlowSection[] = useMemo(
    () => [
      {
        id: "builder",
        label: "Asset Builder & Live Preview",
        badge: `${products.length} Assets`,
      },
      {
        id: "funnel",
        label: "Shopping Affiliate & Funnel Analyzer",
        badge: "2026 Rails",
      },
    ],
    [products.length]
  );

  return (
    <div className="space-y-6">
      <PageHeroCard
        accent="amber_teal"
        badge="5+ MONETIZATION RAILS"
        title="Creator Monetization, Shopping & Digital Products"
        subtitle="Build instant eBooks, planners, CSV trackers & landing pages, analyze store funnels, and stack YouTube Shopping Affiliates + Vertical Live Jewels + Memberships."
        icon={Package}
        metrics={[
          { label: "Vault Assets", value: String(products.length) },
          { label: "Revenue Rails", value: "Ad + Shop + Own" },
        ]}
      />

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      <SectionFlowBar
        sections={productSections}
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as ProductTabId)}
        rightSlot={
          activeProduct ? (
            <span className="text-xs font-medium text-slate-500">
              Vault Asset:{" "}
              <span className="font-semibold text-teal-700">{activeProduct.title}</span>
            </span>
          ) : undefined
        }
      />

      <TriColorKpiStrip
        items={[
          {
            label: "Vault Digital Assets",
            value: String(products.length),
            sub: "Ready-to-Sell Creator IP",
            color: "teal",
            pct: Math.min(100, Math.max(25, products.length * 18)),
          },
          {
            label: "Active Revenue Rails",
            value: "5+ Streams",
            sub: "AdSense, Shopping, Live Jewels & Direct",
            color: "indigo",
            pct: 92,
          },
          {
            label: "Store Est. Revenue",
            value: storeAnalysis ? `$${storeAnalysis.est_monthly_revenue_usd.toLocaleString()}` : "$29–$99",
            sub: storeAnalysis ? `${storeAnalysis.est_conversion_rate_pct.toFixed(1)}% Store CVR` : "High-Margin Digital Offer",
            color: "amber",
            pct: 85,
          },
          {
            label: "Funnel Readiness",
            value: "2026 Compliant",
            sub: "Zero Spam · Disclosure-Safe Links",
            color: "sky",
            pct: 96,
          },
        ]}
      />

      {/* TAB 1: ASSET BUILDER & LIVE PREVIEW */}
      {activeTab === "builder" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: Product Generator + Saved Library */}
          <div className="space-y-5 xl:col-span-4">
          <form onSubmit={handleCreateProduct} className="studio-card space-y-4 p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Package className="h-4 w-4 text-teal-600" />
              Build Digital Asset
            </h2>

            <div className="grid grid-cols-2 gap-2">
              {PRODUCT_TYPES.map((item) => {
                const Icon = item.icon;
                const active = productType === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => setProductType(item.type)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                      active
                        ? "border-teal-500 bg-teal-50/70 text-teal-800"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Product Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="studio-input"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Niche</label>
                <input
                  type="text"
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  className="studio-input"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Price (USD)</label>
                <input
                  type="number"
                  min={0}
                  max={999}
                  step={1}
                  value={priceUsd}
                  onChange={(e) => setPriceUsd(Number(e.target.value))}
                  className="studio-input"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Target Audience
              </label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="studio-input"
              />
            </div>

            <button type="submit" disabled={creating} className="studio-btn-primary w-full py-2.5">
              {creating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating Asset…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Digital Product
                </>
              )}
            </button>
          </form>

          <div className="studio-card p-4">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">
              Product Vault ({products.length})
            </h3>
            {products.length === 0 ? (
              <p className="text-xs text-slate-500">No digital products built yet.</p>
            ) : (
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {products.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActiveProduct(p)}
                    className={`w-full rounded-lg border p-2.5 text-left transition ${
                      activeProduct?.id === p.id
                        ? "border-teal-500 bg-teal-50/60"
                        : "border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-slate-900">
                        {p.title}
                      </span>
                      <span className="font-mono text-xs font-bold text-amber-700">
                        ${p.price_usd}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      {p.product_type} · {p.primary_filename}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Iframe Preview + Store Analyzer */}
        <div className="space-y-5 xl:col-span-8">
          {activeProduct ? (
            <div className="studio-card overflow-hidden p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{activeProduct.title}</h3>
                  <p className="text-xs text-slate-600">
                    {activeProduct.product_type.toUpperCase()} · {activeProduct.niche} · $
                    {activeProduct.price_usd}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-lg border border-slate-300/70 bg-white/[0.18] p-0.5">
                    <button
                      type="button"
                      onClick={() => setPreviewMode("html")}
                      className={`flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                        previewMode === "html"
                          ? "border-teal-600/60 bg-teal-500/[0.12] text-teal-900"
                          : "border-transparent text-slate-700 hover:text-slate-900"
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode("raw")}
                      className={`flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                        previewMode === "raw"
                          ? "border-teal-600/60 bg-teal-500/[0.12] text-teal-900"
                          : "border-transparent text-slate-700 hover:text-slate-900"
                      }`}
                    >
                      <Code2 className="h-3.5 w-3.5" />
                      Source
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        activeProduct.primary_filename,
                        activeProduct.primary_content
                      )
                    }
                    className="studio-btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5 text-teal-700" />
                    Download {activeProduct.primary_filename}
                  </button>
                </div>
              </div>

              {previewMode === "html" ? (
                <iframe
                  title={activeProduct.title}
                  sandbox="allow-scripts"
                  srcDoc={activeProduct.preview_html}
                  className="h-[420px] w-full rounded-xl border border-slate-300/70 bg-white/[0.90]"
                />
              ) : (
                <pre className="h-[420px] overflow-auto rounded-xl border border-slate-300/65 bg-white/[0.18] p-4 font-mono text-xs text-slate-800">
                  {activeProduct.primary_content}
                </pre>
              )}

              {activeProduct.outline_sections.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {activeProduct.outline_sections.map((sec, idx) => (
                    <span
                      key={idx}
                      className="rounded-md border border-slate-300/65 bg-white/[0.16] px-2.5 py-1 text-[11px] text-slate-700"
                    >
                      {idx + 1}. {sec}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="studio-card flex h-64 items-center justify-center p-6 text-center text-xs text-slate-500">
              Generate a digital product on the left to inspect its live HTML preview &amp; downloadable file.
            </div>
          )}
        </div>
      </div>
      )}

      {/* TAB 2: SHOPPING AFFILIATE & FUNNEL ANALYZER */}
      {activeTab === "funnel" && (
        <div className="space-y-5">
          {/* Store & Affiliate Analyzer */}
          <div className="studio-card space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-700">
                <Store className="h-4 w-4 text-amber-600" />
                Digital Store &amp; Shopping Affiliate Funnel Analyzer
              </h2>
              <span className="rounded-full border border-teal-200 bg-teal-50/70 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700">
                4-Stage Revenue Waterfall
              </span>
            </div>

            <form onSubmit={handleAnalyzeStore} className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={storeInput}
                onChange={(e) => setStoreInput(e.target.value)}
                placeholder="Store name or URL (e.g., gumroad.com/l/focus-system)"
                className="studio-input flex-1"
                required
              />
              <input
                type="text"
                value={storeNiche}
                onChange={(e) => setStoreNiche(e.target.value)}
                placeholder="Niche"
                className="studio-input sm:w-52"
              />
              <button type="submit" disabled={analyzingStore} className="studio-btn-amber shrink-0">
                {analyzingStore ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <TrendingUp className="h-4 w-4" />
                )}
                Analyze Store
              </button>
            </form>

            {storeAnalysis && (
              <div className="space-y-4 pt-1">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="studio-subcard border-t-2 border-t-sky-500 p-3">
                    <p className="text-[11px] text-slate-600">Est. Monthly Visitors</p>
                    <p className="mt-1 text-lg font-bold text-sky-700">
                      {storeAnalysis.est_monthly_visitors.toLocaleString()}
                    </p>
                  </div>
                  <div className="studio-subcard border-t-2 border-t-indigo-500 p-3">
                    <p className="text-[11px] text-slate-600">Conversion Rate</p>
                    <p className="mt-1 text-lg font-bold text-indigo-700">
                      {storeAnalysis.est_conversion_rate_pct.toFixed(1)}%
                    </p>
                  </div>
                  <div className="studio-subcard border-t-2 border-t-amber-500 p-3">
                    <p className="text-[11px] text-slate-600">Avg Order Value</p>
                    <p className="mt-1 text-lg font-bold text-amber-700">
                      ${storeAnalysis.avg_order_value_usd.toFixed(2)}
                    </p>
                  </div>
                  <div className="studio-subcard border-t-2 border-t-teal-500 p-3">
                    <p className="text-[11px] text-slate-600">Est. Monthly Revenue</p>
                    <p className="mt-1 text-lg font-bold text-teal-700">
                      ${storeAnalysis.est_monthly_revenue_usd.toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* 4-Stage Creator Monetization Funnel Waterfall Chart (SVG) */}
                {(() => {
                  const visitors = Math.max(1, storeAnalysis.est_monthly_visitors);
                  const clicks = Math.max(1, Math.round(visitors * 0.08));
                  const leads = Math.max(1, Math.round(clicks * 0.28));
                  const paidCustomers = Math.max(
                    1,
                    Math.round(
                      storeAnalysis.est_monthly_revenue_usd /
                        Math.max(1, storeAnalysis.avg_order_value_usd)
                    )
                  );
                  const leadToPaidPct = ((paidCustomers / leads) * 100).toFixed(1);

                  const stages = [
                    {
                      label: "Monthly Visitors",
                      sub: "100% Top of Funnel",
                      value: visitors,
                      color: "#4f46e5",
                      barRatio: 1.0,
                    },
                    {
                      label: "Funnel Clicks (8%)",
                      sub: "8.0% Bio / Video CTR",
                      value: clicks,
                      color: "#0d9488",
                      barRatio: 0.68,
                    },
                    {
                      label: "Email Leads (28%)",
                      sub: "28.0% Opt-in Capture",
                      value: leads,
                      color: "#4f46e5",
                      barRatio: 0.44,
                    },
                    {
                      label: "Paid Customers",
                      sub: `${leadToPaidPct}% Lead→Sale (${storeAnalysis.est_conversion_rate_pct.toFixed(1)}% Store CVR)`,
                      value: paidCustomers,
                      color: "#d97706",
                      barRatio: 0.26,
                    },
                  ];

                  const svgW = 680;
                  const svgH = 224;
                  const labelW = 152;
                  const barAreaW = 365;
                  const rowH = 34;
                  const rowGap = 8;
                  const topPad = 14;
                  const revBarY = topPad + stages.length * (rowH + rowGap) + 10;
                  const revTarget = Math.max(10000, storeAnalysis.est_monthly_revenue_usd * 1.25);
                  const revRatio = Math.min(
                    1,
                    Math.max(0.12, storeAnalysis.est_monthly_revenue_usd / revTarget)
                  );

                  return (
                    <div className="studio-subcard p-3.5">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-xs font-semibold text-slate-900">
                          4-Stage Creator Monetization Funnel Waterfall
                        </h4>
                        <span className="font-mono text-[11px] font-semibold text-amber-700">
                          {storeAnalysis.store} · AOV ${storeAnalysis.avg_order_value_usd.toFixed(0)}
                        </span>
                      </div>

                      <svg
                        viewBox={`0 0 ${svgW} ${svgH}`}
                        className="h-56 w-full"
                        preserveAspectRatio="xMidYMid meet"
                      >
                        <defs>
                          <linearGradient id="revBarGrad" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#0d9488" />
                            <stop offset="100%" stopColor="#d97706" />
                          </linearGradient>
                        </defs>

                        <rect x="0" y="0" width={svgW} height={svgH} fill="rgba(255,255,255,0.18)" rx="6" />

                        {stages.map((st, idx) => {
                          const y = topPad + idx * (rowH + rowGap);
                          const bw = Math.max(24, barAreaW * st.barRatio);
                          const xStart = labelW;
                          const nextStage = stages[idx + 1];
                          const nextBw = nextStage
                            ? Math.max(24, barAreaW * nextStage.barRatio)
                            : 0;

                          return (
                            <g key={st.label}>
                              {/* Waterfall step-down connector */}
                              {nextStage && (
                                <path
                                  d={`M ${xStart + bw} ${y + rowH} L ${xStart + nextBw} ${y + rowH + rowGap}`}
                                  stroke="#94a3b8"
                                  strokeWidth="1.5"
                                  strokeDasharray="3 3"
                                />
                              )}

                              <text
                                x={labelW - 10}
                                y={y + 14}
                                textAnchor="end"
                                fill="#0f172a"
                                fontSize="11"
                                fontWeight="600"
                              >
                                {st.label}
                              </text>
                              <text
                                x={labelW - 10}
                                y={y + 27}
                                textAnchor="end"
                                fill="#475569"
                                fontSize="9.5"
                              >
                                {st.sub}
                              </text>

                              <rect
                                x={xStart}
                                y={y + 3}
                                width={barAreaW}
                                height={rowH - 6}
                                rx="6"
                                fill="#ffffff"
                                stroke="#e2e8f0"
                                strokeWidth="1"
                              />
                              <rect
                                x={xStart}
                                y={y + 3}
                                width={bw}
                                height={rowH - 6}
                                rx="6"
                                fill={st.color}
                                fillOpacity="0.88"
                              />

                              <text
                                x={xStart + barAreaW + 12}
                                y={y + 21}
                                fill={st.color}
                                fontSize="12"
                                fontWeight="700"
                              >
                                {st.value.toLocaleString()}
                              </text>
                            </g>
                          );
                        })}

                        {/* Projected Monthly Revenue Bar */}
                        <line
                          x1={12}
                          y1={revBarY - 6}
                          x2={svgW - 12}
                          y2={revBarY - 6}
                          stroke="#e2e8f0"
                          strokeWidth="1"
                        />
                        <text
                          x={labelW - 10}
                          y={revBarY + 18}
                          textAnchor="end"
                          fill="#0f172a"
                          fontSize="11.5"
                          fontWeight="700"
                        >
                          Projected Revenue
                        </text>
                        <rect
                          x={labelW}
                          y={revBarY + 2}
                          width={barAreaW}
                          height={24}
                          rx="6"
                          fill="#ffffff"
                          stroke="#e2e8f0"
                          strokeWidth="1"
                        />
                        <rect
                          x={labelW}
                          y={revBarY + 2}
                          width={barAreaW * revRatio}
                          height={24}
                          rx="6"
                          fill="url(#revBarGrad)"
                        />
                        <text
                          x={labelW + barAreaW + 12}
                          y={revBarY + 18}
                          fill="#047857"
                          fontSize="13"
                          fontWeight="800"
                        >
                          ${storeAnalysis.est_monthly_revenue_usd.toLocaleString()}/mo
                        </text>
                      </svg>
                    </div>
                  );
                })()}

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <h4 className="mb-2 text-xs font-semibold text-teal-700">Top Funnel Hooks</h4>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {storeAnalysis.top_funnel_hooks.map((h, i) => (
                        <li key={i}>• {h}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <h4 className="mb-2 text-xs font-semibold text-amber-700">UGC Ad Angles</h4>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {storeAnalysis.ugc_ad_angles.map((a, i) => (
                        <li key={i}>• {a}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <h4 className="mb-2 text-xs font-semibold text-sky-700">Gaps to Exploit</h4>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {storeAnalysis.gaps_to_exploit.map((g, i) => (
                        <li key={i}>• {g}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Shopping Affiliate Tagging & Jewels / Memberships Upsell Tips */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="studio-card space-y-2.5 p-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <ShoppingBag className="h-4 w-4 text-teal-600" />
                  YouTube Shopping Affiliate Tagging
                </h3>
                <span className="rounded-full border border-teal-200 bg-teal-50/70 px-2 py-0.5 text-[10px] font-bold text-teal-700">
                  16:9 + Shorts
                </span>
              </div>
              <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700">
                <li className="flex items-start gap-2">
                  <Tag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                  <span>
                    Tag physical tools, books &amp; tech directly via YouTube Shopping Affiliate in 16:9 teardowns and ≤180s Shorts demos.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Tag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                  <span>
                    Pair tagged gear with a matching CSV comparison tracker or eBook bundle from your Product Vault to capture dual revenue.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Tag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                  <span>
                    Check the <span className="font-semibold">Paid Promotion</span> box whenever a brand provides sponsorship or gifted hardware.
                  </span>
                </li>
              </ul>
            </div>

            <div className="studio-card space-y-2.5 p-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Gem className="h-4 w-4 text-amber-600" />
                  Vertical Live Jewels &amp; Gifts
                </h3>
                <span className="rounded-full border border-amber-200 bg-amber-50/70 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                  500+ Subs Tier
                </span>
              </div>
              <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700">
                <li>
                  • Unlock Fan Funding early at <span className="font-semibold">500 subs</span> + 3,000 watch hours (or 3M Shorts views) before full AdSense YPP.
                </li>
                <li>
                  • Run weekly 9:16 Vertical Live Q&amp;As or live builds where viewers send <span className="font-semibold">Jewels &amp; Gifts</span> inside the Shorts feed.
                </li>
                <li>
                  • Pin your flagship digital planner or Shopping shelf item during peak live chat spikes without breaking Zero-CTA flow.
                </li>
              </ul>
            </div>

            <div className="studio-card space-y-2.5 p-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Crown className="h-4 w-4 text-emerald-600" />
                  Memberships &amp; Hype Upsell Funnel
                </h3>
                <span className="rounded-full border border-emerald-200 bg-emerald-50/70 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  Recurring MRR
                </span>
              </div>
              <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700">
                <li>
                  • Convert repeat Jewel gifters &amp; eBook buyers into <span className="font-semibold">$4.99–$19.99/mo Channel Memberships</span> with monthly CSV templates &amp; behind-the-scenes workflows.
                </li>
                <li>
                  • Keep <span className="font-semibold">Made for Kids = Off</span> on adult/general channels so Memberships, Hype, Super Chat &amp; Shopping remain active.
                </li>
                <li>
                  • Use <span className="font-semibold">YouTube Hype</span> points during the first 7 days of upload to surface high-retention videos on regional leaderboards.
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      <SectionNavFooter
        sections={productSections}
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as ProductTabId)}
      />
    </div>
  );
};
