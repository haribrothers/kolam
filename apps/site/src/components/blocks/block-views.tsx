"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { DataBlockView } from "@/components/data-blocks/data-block-view";

interface BlockView {
  View: ComponentType;
  /** A part of a page, shown with space around it; a section fills the width on its own. */
  part?: boolean;
  /** A section from further down a page, without the page's h1, which the preview adds. */
  section?: boolean;
}

/** Each gallery block's own file by name, with its sample content, as `kolam add` installs it. */
export const blockViews: Readonly<Record<string, BlockView>> = {
  "hero-01": { View: dynamic(() => import("@internal/ui/blocks/hero-01").then((m) => m.Hero01)) },
  "hero-02": { View: dynamic(() => import("@internal/ui/blocks/hero-02").then((m) => m.Hero02)) },
  "features-02": {
    View: dynamic(() => import("@internal/ui/blocks/features-02").then((m) => m.Features02)),
    section: true,
  },
  "pricing-02": {
    View: dynamic(() => import("@internal/ui/blocks/pricing-02").then((m) => m.Pricing02)),
    section: true,
  },
  "testimonials-01": {
    View: dynamic(() =>
      import("@internal/ui/blocks/testimonials-01").then((m) => m.Testimonials01),
    ),
    section: true,
  },
  "cta-01": {
    View: dynamic(() => import("@internal/ui/blocks/cta-01").then((m) => m.Cta01)),
    section: true,
  },
  "faq-01": {
    View: dynamic(() => import("@internal/ui/blocks/faq-01").then((m) => m.Faq01)),
    section: true,
  },
  "footer-02": {
    View: dynamic(() => import("@internal/ui/blocks/footer-02").then((m) => m.Footer02)),
    section: true,
  },
  "sign-in-01": { View: dynamic(() => import("./demos/sign-in").then((m) => m.SignInDemo)) },
  "sign-up-01": { View: dynamic(() => import("./demos/sign-up").then((m) => m.SignUpDemo)) },
  "otp-01": { View: dynamic(() => import("./demos/otp").then((m) => m.OtpDemo)) },
  "reset-01": { View: dynamic(() => import("./demos/reset").then((m) => m.ResetDemo)) },
  "onboarding-02": {
    View: dynamic(() => import("./demos/onboarding").then((m) => m.OnboardingDemo)),
    part: true,
  },
  "sidebar-02": { View: dynamic(() => import("./demos/sidebar").then((m) => m.SidebarDemo)) },
  "dashboard-01": {
    View: dynamic(() => import("./demos/dashboard").then((m) => m.DashboardDemo)),
  },
  "settings-01": { View: dynamic(() => import("./demos/settings").then((m) => m.SettingsDemo)) },
  "empty-01": {
    View: dynamic(() => import("@internal/ui/blocks/empty-01").then((m) => m.Empty01)),
    section: true,
  },
  "empty-02": {
    View: dynamic(() => import("@internal/ui/blocks/empty-02").then((m) => m.Empty02)),
    section: true,
  },
  "error-404": { View: dynamic(() => import("./demos/errors").then((m) => m.NotFoundDemo)) },
  "error-500": { View: dynamic(() => import("./demos/errors").then((m) => m.ServerErrorDemo)) },
  "maintenance-01": {
    View: dynamic(() => import("./demos/maintenance").then((m) => m.MaintenanceDemo)),
  },
  "storefront-01": {
    View: dynamic(() => import("./demos/storefront").then((m) => m.StorefrontDemo)),
  },
  "data-table-01": { View: () => <DataBlockView name="data-table-01" />, part: true },
  "charts-01": { View: () => <DataBlockView name="charts-01" />, part: true },
  "agent-chat-01": {
    View: dynamic(() => import("./demos/agent-chat").then((m) => m.AgentChatDemo)),
  },
  "checkout-01": { View: dynamic(() => import("./demos/shop").then((m) => m.CheckoutDemo)) },
  "order-confirmation-01": {
    View: dynamic(() => import("./demos/shop").then((m) => m.OrderConfirmationDemo)),
  },
  "product-detail-01": {
    View: dynamic(() => import("./demos/shop").then((m) => m.ProductDetailDemo)),
  },
  // The AI blocks, each with a sample that streams, waits or asks as its story shows.
  "ai-chat": {
    View: dynamic(() => import("./demos/ai").then((m) => m.ChatDemo)),
    section: true,
  },
  "ai-message": {
    View: dynamic(() => import("./demos/ai").then((m) => m.MessageDemo)),
    part: true,
  },
  "ai-prompt-input": {
    View: dynamic(() => import("./demos/ai").then((m) => m.PromptInputDemo)),
    part: true,
  },
  "ai-model-selector": {
    View: dynamic(() => import("./demos/ai").then((m) => m.ModelSelectorDemo)),
    part: true,
  },
  "ai-context": {
    View: dynamic(() => import("./demos/ai").then((m) => m.ContextDemo)),
    part: true,
  },
  "ai-suggestion": {
    View: dynamic(() => import("./demos/ai").then((m) => m.SuggestionDemo)),
    part: true,
  },
  "ai-checkpoint": {
    View: dynamic(() => import("./demos/ai").then((m) => m.CheckpointDemo)),
    part: true,
  },
  "ai-reasoning": {
    View: dynamic(() => import("./demos/ai").then((m) => m.ReasoningDemo)),
    part: true,
  },
  "ai-chain-of-thought": {
    View: dynamic(() => import("./demos/ai").then((m) => m.ChainOfThoughtDemo)),
    part: true,
  },
  "ai-plan": {
    View: dynamic(() => import("./demos/ai").then((m) => m.PlanDemo)),
    part: true,
  },
  "ai-queue": {
    View: dynamic(() => import("./demos/ai").then((m) => m.QueueDemo)),
    part: true,
  },
  "ai-task": {
    View: dynamic(() => import("./demos/ai").then((m) => m.TaskDemo)),
    part: true,
  },
  "ai-subagent": {
    View: dynamic(() => import("./demos/ai").then((m) => m.SubagentDemo)),
    part: true,
  },
  "ai-sources": {
    View: dynamic(() => import("./demos/ai").then((m) => m.SourcesDemo)),
    part: true,
  },
  "ai-inline-citation": {
    View: dynamic(() => import("./demos/ai").then((m) => m.InlineCitationDemo)),
    part: true,
  },
  "ai-tool": {
    View: dynamic(() => import("./demos/ai").then((m) => m.ToolDemo)),
    part: true,
  },
  "ai-confirmation": {
    View: dynamic(() => import("./demos/ai").then((m) => m.ConfirmationDemo)),
    part: true,
  },
  "ai-terminal": {
    View: dynamic(() => import("./demos/ai").then((m) => m.TerminalDemo)),
    part: true,
  },
  "ai-stack-trace": {
    View: dynamic(() => import("./demos/ai").then((m) => m.StackTraceDemo)),
    part: true,
  },
  "ai-test-results": {
    View: dynamic(() => import("./demos/ai").then((m) => m.TestResultsDemo)),
    part: true,
  },
  "ai-file-tree": {
    View: dynamic(() => import("./demos/ai").then((m) => m.FileTreeDemo)),
    part: true,
  },
  "ai-agent-routing": {
    View: dynamic(() => import("./demos/ai").then((m) => m.AgentRoutingDemo)),
    part: true,
  },
  "tool-run-view": {
    View: dynamic(() => import("./demos/tool-run").then((m) => m.ToolRunDemo)),
  },
};
