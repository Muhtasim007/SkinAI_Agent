import {
  MessageSquare,
  FileText,
  Sparkles,
  Calendar,
  ShoppingCart,
  Package,
  Brain,
  SlidersHorizontal,
  Scale,
  BookOpen,
  User,
  Shield,
  Activity,
  Download,
  Database,
  HelpCircle,
  Heart
} from "lucide-react";
import React from "react";

export type NavItem = {
  key: string;
  label: string;
  shortLabel?: string;
  href?: string;
  icon: React.ComponentType<any>;
  badgeKey?: "cart" | "notifications";
  group: "primary" | "commerce" | "analysis" | "account" | "admin";
  roles?: Array<"user" | "admin" | "researcher">;
  actionKey?: "newChat" | "generateReport" | "logout" | "theme" | "preferences" | "cart" | "reports" | "orders" | "grounding";
  description?: string;
};

export const navigationItems: NavItem[] = [
  // Primary Group
  {
    key: "chat",
    label: "New Chat",
    shortLabel: "Chat",
    icon: MessageSquare,
    group: "primary",
    actionKey: "newChat",
    description: "Start a new skincare consultation session"
  },
  {
    key: "reports",
    label: "Reports",
    icon: FileText,
    group: "primary",
    actionKey: "reports",
    description: "Inspect clinical-style skin assessment reports"
  },
  {
    key: "journey",
    label: "Skin Journey",
    shortLabel: "Journey",
    href: "/skin-journey",
    icon: Sparkles,
    group: "primary",
    description: "Track visual assessments over time"
  },
  {
    key: "routine",
    label: "Routine",
    href: "/routine",
    icon: Calendar,
    group: "primary",
    description: "Check off your daily skincare steps"
  },

  // Commerce Group
  {
    key: "cart",
    label: "Shopping Cart",
    shortLabel: "Cart",
    icon: ShoppingCart,
    group: "commerce",
    actionKey: "cart",
    badgeKey: "cart",
    description: "View curated products added to your cart"
  },
  {
    key: "orders",
    label: "Orders",
    icon: Package,
    group: "commerce",
    actionKey: "orders",
    description: "Check status of mock catalog purchases"
  },

  // Analysis Group
  {
    key: "grounding",
    label: "Diagnostic Grounding",
    shortLabel: "Diagnostic",
    icon: Brain,
    group: "analysis",
    actionKey: "grounding",
    description: "Inspect API decision grounding and LLM metrics"
  },
  {
    key: "product-compare",
    label: "Product Compare",
    href: "/chat?panel=compare", // Or deep link context
    icon: Scale,
    group: "analysis",
    description: "Compare products on active safety profiles"
  },
  {
    key: "report-compare",
    label: "Report Compare",
    href: "/reports/compare",
    icon: Scale,
    group: "analysis",
    description: "Compare multiple reports side-by-side"
  },

  // Account Group
  {
    key: "preferences",
    label: "Preferences",
    icon: SlidersHorizontal,
    group: "account",
    actionKey: "preferences",
    description: "Configure allergies, concerns, and options"
  },
  {
    key: "privacy",
    label: "Privacy Center",
    href: "/privacy-center",
    icon: Shield,
    group: "account",
    description: "Manage research sharing and local cache consents"
  },

  // Admin Group
  {
    key: "agent-ops",
    label: "AgentOps Dashboard",
    shortLabel: "AgentOps",
    href: "/agent-ops",
    icon: Activity,
    group: "admin",
    roles: ["admin", "researcher"],
    description: "Analyze LLM token costs, evaluation metrics, and latency"
  },
  {
    key: "research-export",
    label: "Research Export",
    href: "/chat?panel=export",
    icon: Download,
    group: "admin",
    roles: ["admin", "researcher"],
    description: "Export anonymized dataset rows in CSV"
  },
  {
    key: "admin-qa",
    label: "Admin QA Tools",
    shortLabel: "Admin QA",
    href: "/admin",
    icon: Database,
    group: "admin",
    roles: ["admin"],
    description: "Manage product catalogs and clinical evidence records"
  }
];
