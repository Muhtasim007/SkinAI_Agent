"use client";

import * as React from "react";
import { toast } from "sonner";
import SpeechRecognition, {
  useSpeechRecognition,
} from "react-speech-recognition";
import * as faceapi from "face-api.js";
import { apiFetch, AUTH_HEADERS, BACKEND_URL } from "@/lib/backend";
import { parseSSE } from "@/lib/sse";
import { getGlobalLocale } from "@/lib/i18n";
import { SkinReportCard, isReportableSkinSummary } from "@/components/chat/SkinReportCard";
import { CartPanel } from "@/components/chat/CartPanel";
import { CheckoutPanel } from "@/components/chat/CheckoutPanel";
import { OrderTrackingCard } from "@/components/chat/OrderTrackingCard";
import { OrdersPanel, type OrderHistoryItem } from "@/components/chat/OrdersPanel";
import { type OrderSummary } from "@/components/chat/OrderHistoryMessage";
import { ReportHistoryPanel } from "@/components/chat/ReportHistoryPanel";
import type { ProductEvidence } from "@/components/chat/ProductEvidenceCard";
import { isRenderablePendingAction, type ChatBubbleMessage } from "@/components/chat/MessageBubble";
import type { UploadedImageMetadata } from "@/components/chat/UserImageAttachmentCard";
import { AppShell } from "@/components/chat/AppShell";
import { TopGlassNav, type ChatPanelKey } from "@/components/chat/TopGlassNav";
import { CollapsibleSidebar, type ConversationListItem } from "@/components/chat/CollapsibleSidebar";
import { ChatWorkspace } from "@/components/chat/ChatWorkspace";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { RightPanelDrawer } from "@/components/chat/RightPanelDrawer";
import { LiveCameraCapture } from "@/components/camera/LiveCameraCapture";
import { LiveDiagnosticPanel } from "@/components/chat/LiveDiagnosticPanel";
import { ReportQuickLookModal } from "@/components/chat/ReportQuickLookModal";
import { PreferencePanel } from "@/components/chat/PreferencePanel";
import { GroundingPanel } from "@/components/chat/GroundingPanel";
import { ConfirmationModal } from "@/components/chat/ConfirmationModal";
import { ProtectedRoute } from "@/components/auth/AuthProvider";
import { OnboardingTour } from "@/components/onboarding/OnboardingTour";
import { OnboardingChecklist } from "@/components/onboarding/OnboardingChecklist";
import { useAuth } from "@/hooks/useAuth";
import {
  compareReports,
  deletePreferences,
  getLatestAgentTrace,
  getPreferences,
  getReport,
  getReportTrends,
  savePreferences,
  getNotifications,
} from "@/lib/backend";
import { approveAgentAction, declineAgentAction } from "@/lib/agent-actions";
import { FaceGatekeeperV2Result, FaceGatekeeperQualityStatus } from "@/components/chat/ImageQualityBadge";
import { mergeMessagesById } from "@/lib/chat/mergeMessages";
import { AssistantStage } from "@/components/chat/AssistantThinkingIndicator";
import {
  GENERIC_IMAGE_ANALYSIS_FAILURE_TEXT,
  isGenericImageAnalysisFailureMessage,
  isHiddenPatientDebugMessage,
  removeFalseGenericImageFailure,
} from "@/lib/chat/debug-message-filter";
import { removeFalseGenericImageFailures } from "@/lib/chat/removeFalseGenericFailures";
import { CaptureGuidanceCard } from "@/components/chat/CaptureGuidanceCard";
import { useCommandBar } from "@/hooks/useCommandBar";
import { CommandBar } from "@/components/search/CommandBar";
import { ProductCompareDrawer } from "@/components/products/ProductCompareDrawer";
import { NotificationCenter } from "@/components/notifications/NotificationCenter";
import { isAdminUser } from "@/lib/auth/isAdminUser";
import { dedupeAttachments, getCartAttachmentActionId } from "@/lib/chat/dedupeAttachments";

type ChatMessage = ChatBubbleMessage & {
  id: string;
  _id?: string;
  tempId?: string;
  createdAt?: string;
  metadata?: Record<string, unknown>;
};

function sanitizeIncomingMessages(messages: ChatMessage[]): ChatMessage[] {
  return removeFalseGenericImageFailure(
    messages.filter((message) => !isHiddenPatientDebugMessage(message)),
  );
}

function mergeSanitizedMessages(existing: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  return mergeMessagesById(
    sanitizeIncomingMessages(existing),
    sanitizeIncomingMessages(incoming),
  );
}

function sanitizeMessageState(messages: ChatMessage[]): ChatMessage[] {
  return mergeMessagesById([], sanitizeIncomingMessages(messages));
}

type JsonRecord = Record<string, unknown>;

type ActivePanel = ChatPanelKey | null;

export default function ChatPage() {
  const auth = useAuth();
  const [conversations, setConversations] = React.useState<
    ConversationListItem[]
  >([]);
  const [conversationId, setConversationId] = React.useState<string | null>(
    null,
  );
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [assistantStage, setAssistantStage] = React.useState<AssistantStage | null>(null);
  const [pendingAssistant, setPendingAssistant] = React.useState<{
    tempId: string;
    requestId: string;
    stage: AssistantStage;
    streamBuffer: string;
    finalMessage?: ChatMessage | null;
    revealMode: "thinking" | "streaming" | "revealing" | "done";
  } | null>(null);
  const [imageFile, setImageFile] = React.useState<File | null>(null);
  const [currentAnalysisImageFile, setCurrentAnalysisImageFile] = React.useState<File | null>(null);
  const [qualityResult, setQualityResult] = React.useState<FaceGatekeeperV2Result | null>(null);
  const [uploadTimestamp, setUploadTimestamp] = React.useState<string | null>(
    null,
  );
  const [analysisStatus, setAnalysisStatus] = React.useState("Idle");
  const [skinAnalysis, setSkinAnalysis] = React.useState<unknown>(null);
  const [skinSummary, setSkinSummary] = React.useState<Record<string, unknown> | null>(
    null,
  );
  const [latestUploadMetadata, setLatestUploadMetadata] =
    React.useState<UploadedImageMetadata | null>(null);
  const [safetyTriage, setSafetyTriage] = React.useState<JsonRecord | null>(null);
  const [recommendationGrounding, setRecommendationGrounding] =
    React.useState<JsonRecord | null>(null);
  const [productEvidence, setProductEvidence] = React.useState<ProductEvidence[]>(
    [],
  );
  const [actionTrace, setActionTrace] = React.useState<JsonRecord | null>(null);
  const [cart, setCart] = React.useState<JsonRecord | null>(null);
  const [checkoutSession, setCheckoutSession] = React.useState<JsonRecord | null>(null);
  const [checkoutFlags, setCheckoutFlags] = React.useState({
    confirmCheckout: false,
    acceptNonMedicalDisclaimer: false,
    acceptSandboxCheckout: false,
  });
  const [order, setOrder] = React.useState<JsonRecord | null>(null);
  const [orders, setOrders] = React.useState<OrderHistoryItem[]>([]);
  const [report, setReport] = React.useState<JsonRecord | null>(null);
  const [reports, setReports] = React.useState<JsonRecord[]>([]);
  const [quickLookReport, setQuickLookReport] = React.useState<JsonRecord | null>(null);
  const [quickLookOpen, setQuickLookOpen] = React.useState(false);
  const [reportTrends, setReportTrends] = React.useState<JsonRecord | null>(null);
  const [reportComparison, setReportComparison] = React.useState<JsonRecord | null>(null);
  const [preferences, setPreferences] = React.useState<JsonRecord | null>(null);
  const [latestTrace, setLatestTrace] = React.useState<JsonRecord | null>(null);
  const [confirmRoutineOpen, setConfirmRoutineOpen] = React.useState(false);
  const [confirmDeletePreferencesOpen, setConfirmDeletePreferencesOpen] = React.useState(false);
  const [addingProductId, setAddingProductId] = React.useState<string | null>(null);
  const [addedProductIds, setAddedProductIds] = React.useState<Set<string>>(
    () => new Set(),
  );
  const [sidebarOpen, setSidebarOpen] = React.useState(true);
  const [activePanel, setActivePanel] = React.useState<ActivePanel>(null);
  const [viewMode, setViewMode] = React.useState<"patient" | "expert">("patient");
  const { isOpen: commandBarOpen, setIsOpen: setCommandBarOpen } = useCommandBar();
  const [comparedProductIds, setComparedProductIds] = React.useState<string[]>([]);
  const [isCameraOpen, setIsCameraOpen] = React.useState(false);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = React.useState(0);

  React.useEffect(() => {
    const saved = localStorage.getItem("skinagent.analysisViewMode");
    if (saved === "patient" || saved === "expert") {
      setViewMode(saved);
    }
  }, []);

  React.useEffect(() => {
    if (!auth.authenticated) return;
    getNotifications()
      .then((res) => {
        if (res.ok) {
          const count = (res.notifications || []).filter((n) => n.status === "unread").length;
          setUnreadNotificationsCount(count);
        }
      })
      .catch(console.error);
  }, [auth.authenticated]);

  const handleToggleViewMode = (mode: "patient" | "expert") => {
    setViewMode(mode);
    localStorage.setItem("skinagent.analysisViewMode", mode);
  };

  const [theme, setTheme] = React.useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "light";
    return window.localStorage.getItem("skinagent-theme") === "dark"
      ? "dark"
      : "light";
  });
  const [chatSearch, setChatSearch] = React.useState("");
  const [renamingId, setRenamingId] = React.useState<string | null>(null);
  const [renameValue, setRenameValue] = React.useState("");

  const abortRef = React.useRef<AbortController | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);
  const [isNearBottom, setIsNearBottom] = React.useState(true);
  const faceModelsLoadedRef = React.useRef(false);
  const faceModelsLoadingRef = React.useRef<Promise<void> | null>(null);

  const pendingRequestRef = React.useRef<{
    requestId: string;
    conversationId: string | null;
    tempAssistantId: string;
    startedAt: number;
    hasFinalEvent: boolean;
    isRecovering: boolean;
  } | null>(null);

  const hasFinalEventRef = React.useRef(false);
  const isRecoveringRef = React.useRef(false);

  const pendingUploadRef = React.useRef<{
    conversationId: string | null;
    startedAt: Date;
  } | null>(null);
  const conversationIdRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);

  const {
    transcript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition,
  } = useSpeechRecognition();
  const lastTranscriptRef = React.useRef("");

  React.useEffect(() => {
    if (!listening || !transcript) return;
    const prev = lastTranscriptRef.current;
    const delta = transcript.startsWith(prev)
      ? transcript.slice(prev.length)
      : transcript;
    if (delta.trim()) setInput((x) => (x ? `${x}${delta}` : delta));
    lastTranscriptRef.current = transcript;
  }, [transcript, listening]);

  const imagePreviewUrl = React.useMemo(
    () => (imageFile ? URL.createObjectURL(imageFile) : null),
    [imageFile],
  );

  React.useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  React.useEffect(() => {
    if (!auth.authenticated) return;
    queueMicrotask(() => {
      Promise.allSettled([
        loadConversations(),
        loadCart(),
        loadReports(),
        loadOrders(),
        loadLatestOrder(),
        loadPreferences(),
        loadLatestTrace(),
        loadReportTrends(),
      ]).then((results) => {
        const rejected = results.find((r) => r.status === "rejected");
        if (rejected && rejected.status === "rejected") toast.error(String(rejected.reason));
      });
    });
  }, [auth.authenticated]);

  React.useEffect(() => {
    if (!auth.authenticated) return;
    const panel = new URLSearchParams(window.location.search).get("panel");
    if (panel === "reports" || panel === "orders" || panel === "cart" || panel === "grounding" || panel === "preferences") {
      queueMicrotask(() => setActivePanel(panel));
    }
  }, [auth.authenticated]);

  React.useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem("skinagent-theme", theme);
  }, [theme]);

  const isUserNearBottom = React.useCallback((el: HTMLElement, threshold = 160) => {
    return el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
  }, []);

  const scrollToBottom = React.useCallback((behavior: ScrollBehavior = "smooth") => {
    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior, block: "end" });
    });
  }, []);

  const handleScroll = React.useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    setIsNearBottom(isUserNearBottom(el));
  }, [isUserNearBottom]);

  React.useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", handleScroll);
    };
  }, [handleScroll]);

  React.useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom("auto");
    }
  }, [conversationId, messages.length, scrollToBottom]);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      const currentUrlId = url.searchParams.get("conversationId");
      if (conversationId) {
        if (currentUrlId !== conversationId) {
          url.searchParams.set("conversationId", conversationId);
          window.history.replaceState({}, "", url.toString());
        }
      } else {
        if (currentUrlId) {
          url.searchParams.delete("conversationId");
          window.history.replaceState ? window.history.replaceState({}, "", url.toString()) : null;
        }
      }
    }
  }, [conversationId]);

  React.useEffect(() => {
    if (!auth.authenticated) return;
    const params = new URLSearchParams(window.location.search);
    const urlConvId = params.get("conversationId");
    if (urlConvId && urlConvId !== conversationId) {
      openConversation(urlConvId).catch(console.error);
    }
  }, [auth.authenticated, conversationId]);

  async function ensureFaceModelsLoaded() {
    if (faceModelsLoadedRef.current) return;
    if (faceModelsLoadingRef.current) return faceModelsLoadingRef.current;

    faceModelsLoadingRef.current = (async () => {
      const localUri = "/models";
      const cdnUri =
        "https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights";

      try {
        await faceapi.nets.tinyFaceDetector.loadFromUri(localUri);
        faceModelsLoadedRef.current = true;
        return;
      } catch {
        // Fall through to CDN so the demo still works without local weights.
      }

      await faceapi.nets.tinyFaceDetector.loadFromUri(cdnUri);
      faceModelsLoadedRef.current = true;
    })();

    return faceModelsLoadingRef.current;
  }

  async function logQualityCheck(quality: FaceGatekeeperV2Result) {
    try {
      await fetch(`${BACKEND_URL}/api/chat/quality-log`, {
        method: "POST",
        credentials: "include",
        headers: {
          ...AUTH_HEADERS,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: quality.quality.status,
          score: quality.quality.score,
          faceCount: quality.face.faceCount,
          faceSizeRatio: quality.face.faceSizeRatio,
          centerednessScore: quality.face.centerednessScore,
          warnings: quality.quality.warnings,
          failReasons: quality.quality.failReasons,
        }),
      });
    } catch (err) {
      console.error("Failed to log quality check:", err);
    }
  }

  async function cropFaceFromImage(file: File): Promise<File | null> {
    await ensureFaceModelsLoaded();

    const img = await fileToHtmlImage(file);
    const detections = await faceapi.detectAllFaces(
      img,
      new faceapi.TinyFaceDetectorOptions({
        inputSize: 416,
        scoreThreshold: 0.5,
      }),
    );

    const quality = assessImageQuality(file, img, detections);
    setQualityResult(quality);

    await logQualityCheck(quality);

    if (quality.quality.status === "FAIL") {
      const errMsg = quality.reason || "Image quality assessment failed.";
      toast.error(errMsg);
      return null;
    }

    const best = detections.reduce((a, b) => {
      const areaA = a.box.width * a.box.height;
      const areaB = b.box.width * b.box.height;
      return areaB > areaA ? b : a;
    });

    const margin = 0.25;
    const x = Math.max(0, best.box.x - best.box.width * margin);
    const y = Math.max(0, best.box.y - best.box.height * margin);
    const w = Math.min(img.width - x, best.box.width * (1 + margin * 2));
    const h = Math.min(img.height - y, best.box.height * (1 + margin * 2));

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.floor(w));
    canvas.height = Math.max(1, Math.floor(h));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.drawImage(img, x, y, w, h, 0, 0, canvas.width, canvas.height);

    const blob: Blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("toBlob failed"))),
        "image/jpeg",
        0.92,
      );
    });

    return new File([blob], `face_${file.name || "upload"}`.replace(/\s+/g, "_"), {
      type: "image/jpeg",
    });
  }

  async function handleCameraCapture(file: File) {
    try {
      setAnalysisStatus("Assessing image quality");
      toast.message("Running quality checks...");
      const cropped = await cropFaceFromImage(file);
      if (!cropped) {
        setImageFile(null);
        setCurrentAnalysisImageFile(null);
        setUploadTimestamp(null);
        setAnalysisStatus("Validation failed");
        return;
      }
      setImageFile(cropped);
      setCurrentAnalysisImageFile(null);
      setUploadTimestamp(new Date().toISOString());
      setAnalysisStatus("Ready to analyze");
    } catch (err) {
      toast.error(`Face processing failed: ${err instanceof Error ? err.message : String(err)}`);
      setImageFile(null);
      setCurrentAnalysisImageFile(null);
      setUploadTimestamp(null);
      setQualityResult(null);
      setAnalysisStatus("Face processing failed");
    } finally {
      setIsCameraOpen(false);
    }
  }

  async function loadConversations() {
    const res = await fetch(`${BACKEND_URL}/api/conversations`, {
      credentials: "include",
      headers: AUTH_HEADERS,
    });
    if (!res.ok) throw new Error(await res.text());
    const json = (await res.json()) as {
      conversations: ConversationListItem[];
    };
    setConversations(json.conversations);
  }

  function startNewChat() {
    abortRef.current?.abort();
    pendingRequestRef.current = null;
    pendingUploadRef.current = null;
    conversationIdRef.current = null;
    hasFinalEventRef.current = false;
    isRecoveringRef.current = false;
    setIsStreaming(false);
    setAssistantStage(null);
    setConversationId(null);
    setPendingAssistant(null);
    setMessages([]);
    setImageFile(null);
    setCurrentAnalysisImageFile(null);
    setQualityResult(null);
    setUploadTimestamp(null);
    setAnalysisStatus("Idle");
    setSkinSummary(null);
    setSkinAnalysis(null);
    setLatestUploadMetadata(null);
    setSafetyTriage(null);
    setRecommendationGrounding(null);
    setProductEvidence([]);
    setAddedProductIds(new Set());
    setActionTrace(null);
    setReport(null);
  }

  async function renameConversation(id: string) {
    const title = renameValue.trim();
    if (!title) return;
    try {
      const json = await apiFetch<{ conversation: ConversationListItem }>(
        `/api/conversations/${encodeURIComponent(id)}`,
        { method: "PATCH", json: { title } },
      );
      setConversations((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...json.conversation } : item)),
      );
      setRenamingId(null);
      setRenameValue("");
      toast.success("Chat renamed.");
    } catch (e) {
      toast.error(String(e));
    }
  }

  async function openConversation(id: string) {
    abortRef.current?.abort();
    pendingRequestRef.current = null;
    setIsStreaming(false);
    setAssistantStage(null);
    setPendingAssistant(null);
    hasFinalEventRef.current = false;
    isRecoveringRef.current = false;
    const res = await fetch(`${BACKEND_URL}/api/conversations/${id}`, {
      credentials: "include",
      headers: AUTH_HEADERS,
    });
    if (!res.ok) throw new Error(await res.text());
    const json = (await res.json()) as {
      messages: Array<{ id: string; role: string; content: string; toolName?: string; metadata?: JsonRecord; attachments?: any[]; createdAt?: string }>;
      skinAnalysis?: unknown;
    };
    setConversationId(id);
    conversationIdRef.current = id;
    setImageFile(null);
    setCurrentAnalysisImageFile(null);
    setQualityResult(null);
    setUploadTimestamp(null);

    const chatBubbleMessages: ChatMessage[] = [];
    let currentSkinAnalysis: any = null;
    let currentReport: any = null;

    for (const m of json.messages) {
      if (m.role === "tool") {
        try {
          const parsedContent = JSON.parse(m.content);
          if (m.toolName === "skin_analysis" && parsedContent.toolResult) {
            currentSkinAnalysis = parsedContent.toolResult;
          }
          if (m.toolName === "report_generate" && parsedContent.report) {
            currentReport = parsedContent.report;
          }
        } catch (e) {
          // ignore parsing error
        }
      } else if (m.role === "user") {
        currentSkinAnalysis = null;
        currentReport = null;

        chatBubbleMessages.push({
          id: m.id,
          role: "user",
          content: m.content,
          metadata: m.metadata,
          createdAt: m.createdAt,
          imageMetadata: getUploadedImageMetadata(m.metadata),
        });
      } else if (m.role === "assistant") {
        const meta = (m.metadata || {}) as JsonRecord;
        const skinAnalysisVal = meta.skinAnalysis || currentSkinAnalysis || null;
        const reportVal = meta.report || currentReport || null;

        const skinSummaryVal = skinAnalysisVal ? summarizeSkin(skinAnalysisVal) : null;
        const uploadMetadataVal = skinAnalysisVal ? getUploadedImageMetadata(skinAnalysisVal) : null;

        const groundingVal = meta.recommendationGrounding as JsonRecord | undefined;
        const personalizationVal = meta.personalization as JsonRecord | undefined;

        chatBubbleMessages.push({
          id: m.id,
          role: "assistant",
          content: m.content,
          metadata: meta,
          createdAt: m.createdAt,
          orders: meta.orders as OrderSummary[] | undefined,
          skinAnalysis: skinAnalysisVal,
          skinSummary: skinSummaryVal,
          uploadMetadata: uploadMetadataVal,
          safetyTriage: (meta.safetyTriage as JsonRecord) || null,
          recommendationGrounding: (meta.recommendationGrounding as JsonRecord) || null,
          productEvidence: (meta.productEvidence as ProductEvidence[]) || null,
          report: reportVal as JsonRecord | null,
          trace: (meta.actionTrace || meta.trace) as JsonRecord | null,
          personalizationActive: groundingVal?.personalizationUsed === true || personalizationVal?.used === true,
          pendingAction: meta.pendingAction || null,
          attachments: dedupeAttachments(m.attachments || []),
        });
      }
    }

    const sanitizedChatBubbleMessages = sanitizeMessageState(chatBubbleMessages);
    setMessages(removeFalseGenericImageFailures(sanitizedChatBubbleMessages));

    // Sync page-level states to match the latest assistant response
    const lastAssistantMsg = [...sanitizedChatBubbleMessages].reverse().find((m) => m.role === "assistant");
    if (lastAssistantMsg) {
      if (lastAssistantMsg.skinAnalysis) {
        setSkinAnalysis(lastAssistantMsg.skinAnalysis);
        setSkinSummary(lastAssistantMsg.skinSummary || null);
        setLatestUploadMetadata(lastAssistantMsg.uploadMetadata || null);
      } else if (json.skinAnalysis) {
        setSkinAnalysis(json.skinAnalysis);
        setSkinSummary(summarizeSkin(json.skinAnalysis));
        setLatestUploadMetadata(getUploadedImageMetadata(json.skinAnalysis));
      } else {
        setSkinAnalysis(null);
        setSkinSummary(null);
        setLatestUploadMetadata(null);
      }
      setSafetyTriage(lastAssistantMsg.safetyTriage ?? null);
      setRecommendationGrounding(lastAssistantMsg.recommendationGrounding ?? null);
      setProductEvidence(lastAssistantMsg.productEvidence ?? []);
      setReport(lastAssistantMsg.report ?? null);
      setActionTrace(lastAssistantMsg.trace ?? null);
      setLatestTrace(lastAssistantMsg.trace ?? null);
    } else {
      if (json.skinAnalysis) {
        setSkinAnalysis(json.skinAnalysis);
        setSkinSummary(summarizeSkin(json.skinAnalysis));
        setLatestUploadMetadata(getUploadedImageMetadata(json.skinAnalysis));
      } else {
        setSkinAnalysis(null);
        setSkinSummary(null);
        setLatestUploadMetadata(null);
      }
      setSafetyTriage(null);
      setRecommendationGrounding(null);
      setProductEvidence([]);
      setReport(null);
      setActionTrace(null);
      setLatestTrace(null);
    }
  }

  async function loadCart() {
    const json = await apiFetch<{ cart: JsonRecord }>("/api/cart");
    setCart(json.cart);
  }

  async function loadReports() {
    const json = await apiFetch<{ reports: JsonRecord[] }>("/api/reports");
    setReports(json.reports ?? []);
  }

  async function loadReportTrends() {
    const json = await getReportTrends();
    setReportTrends(json.trends ?? null);
  }

  async function loadPreferences() {
    const json = await getPreferences();
    setPreferences(json.preferences ?? null);
  }

  async function loadLatestTrace() {
    const json = await getLatestAgentTrace();
    setLatestTrace(json.trace ?? null);
  }

  async function openReportQuickLook(reportId: string) {
    try {
      const json = await getReport(reportId);
      setQuickLookReport(json.report);
      setQuickLookOpen(true);
    } catch (e) {
      toast.error(String(e));
    }
  }

  function openFullReport(reportId: string) {
    window.location.href = `/reports/${encodeURIComponent(reportId)}`;
  }

  async function compareTopReports(leftReportId: string, rightReportId: string) {
    try {
      const json = await compareReports(leftReportId, rightReportId);
      setReportComparison(json.comparison ?? null);
      toast.success("Report comparison loaded.");
    } catch (e) {
      toast.error(String(e));
    }
  }

  async function loadLatestOrder() {
    const json = await apiFetch<{ order: JsonRecord | null }>("/api/orders/latest");
    setOrder(json.order ?? null);
  }

  async function loadOrders() {
    const json = await apiFetch<{ orders: OrderHistoryItem[] }>("/api/orders");
    setOrders(json.orders ?? []);
  }

  React.useEffect(() => {
    if (!auth.authenticated) return;
    if (activePanel === "orders") {
      Promise.allSettled([loadOrders(), loadLatestOrder()]).then((results) => {
        const rejected = results.find((r) => r.status === "rejected");
        if (rejected && rejected.status === "rejected") toast.error(String(rejected.reason));
      });
    }
    if (activePanel === "cart") loadCart().catch((e) => toast.error(String(e)));
    if (activePanel === "reports") {
      Promise.allSettled([loadReports(), loadReportTrends()]).then((results) => {
        const rejected = results.find((r) => r.status === "rejected");
        if (rejected && rejected.status === "rejected") toast.error(String(rejected.reason));
      });
    }
    if (activePanel === "preferences") loadPreferences().catch((e) => toast.error(String(e)));
    if (activePanel === "grounding") loadLatestTrace().catch((e) => toast.error(String(e)));
  }, [activePanel, auth.authenticated]);

  type SavedAssistantMessage = {
    id: string;
    _id?: string;
    role: string;
    content: string;
    toolName?: string;
    metadata?: JsonRecord;
    attachments?: any[];
    createdAt?: string;
  };

  function sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function fetchConversationMessages(convId: string): Promise<SavedAssistantMessage[]> {
    const res = await fetch(`${BACKEND_URL}/api/conversations/${convId}`, {
      credentials: "include",
      headers: AUTH_HEADERS,
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { messages?: SavedAssistantMessage[] };
    return Array.isArray(json.messages) ? json.messages : [];
  }

  function messageCreatedAtMs(message: SavedAssistantMessage): number {
    if (!message.createdAt) return 0;
    const time = new Date(message.createdAt).getTime();
    return Number.isFinite(time) ? time : 0;
  }

  function findNewestAssistantAfter(
    messages: SavedAssistantMessage[],
    requestStartedAt: number,
  ): SavedAssistantMessage | null {
    const threshold = requestStartedAt - 2000;
    const assistantMsgs = messages
      .filter((message) => {
        const content = String(message.content ?? "").trim();
        const createdAtMs = messageCreatedAtMs(message);
        return (
          message.role === "assistant" &&
          Boolean(content) &&
          (createdAtMs === 0 || createdAtMs >= threshold) &&
          !isHiddenPatientDebugMessage(message) &&
          !isGenericImageAnalysisFailureMessage(message)
        );
      })
      .sort((a, b) => messageCreatedAtMs(a) - messageCreatedAtMs(b));

    return assistantMsgs[assistantMsgs.length - 1] ?? null;
  }

  async function recoverSavedAssistantAfterImageUpload(input: {
    conversationId?: string | null;
    requestStartedAt: number;
    tempAssistantId: string;
    clientRequestId?: string;
    userMessageId?: string;
    maxRetries?: number;
  }): Promise<SavedAssistantMessage | null> {
    const convId = input.conversationId;
    if (!convId) return null;
    
    const maxRetries = input.maxRetries ?? 8;
    const clientRequestId = input.clientRequestId;
    const userMessageId = input.userMessageId;

    if (process.env.NEXT_PUBLIC_DEBUG_SSE_RECOVERY === "true" || process.env.NODE_ENV !== "production") {
      console.log("[SSE recovery] Starting recovery process for conversation:", convId, { clientRequestId });
    }

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        await sleep(1000);
        if (process.env.NEXT_PUBLIC_DEBUG_SSE_RECOVERY === "true" || process.env.NODE_ENV !== "production") {
          console.log(`[SSE recovery] Attempt ${attempt} to recover message from conversation ${convId}`);
        }

        // Attempt 1: Query by clientRequestId & userMessageId recovery endpoint
        if (clientRequestId) {
          let url = `${BACKEND_URL}/api/chat/recover?conversationId=${encodeURIComponent(convId)}&clientRequestId=${encodeURIComponent(clientRequestId)}`;
          if (userMessageId) {
            url += `&userMessageId=${encodeURIComponent(userMessageId)}`;
          }
          const res = await fetch(url, {
            credentials: "include",
            headers: AUTH_HEADERS,
          });
          if (res.ok) {
            const json = await res.json() as { success: boolean; assistantMessage?: SavedAssistantMessage | null };
            if (json.success && json.assistantMessage) {
              if (process.env.NEXT_PUBLIC_DEBUG_SSE_RECOVERY === "true" || process.env.NODE_ENV !== "production") {
                console.log("[SSE recovery] Recovery successful via recover endpoint! Message:", json.assistantMessage.id);
              }
              return json.assistantMessage;
            }
          }
        }

        // Attempt 2: Fallback lookup on full messages list
        const messages = await fetchConversationMessages(convId);
        const assistant = findNewestAssistantAfter(messages, input.requestStartedAt);
        if (assistant) {
          if (process.env.NEXT_PUBLIC_DEBUG_SSE_RECOVERY === "true" || process.env.NODE_ENV !== "production") {
            console.log("[SSE recovery] Recovery successful via history fallback! Message:", assistant.id);
          }
          return assistant;
        }
      } catch (err) {
        console.error(`[recovery] attempt ${attempt} failed:`, err);
      }
    }
    
    if (process.env.NEXT_PUBLIC_DEBUG_SSE_RECOVERY === "true" || process.env.NODE_ENV !== "production") {
      console.log("[SSE recovery] Recovery failed after retries.");
    }
    return null;
  }

  function buildAssistantChatMessage(
    savedMessage: SavedAssistantMessage,
    fallbackMessage?: ChatMessage,
    sessionImageFile?: File | null,
  ): ChatMessage {
    const meta = (savedMessage.metadata || {}) as JsonRecord;
    const skinAnalysisVal = meta.skinAnalysis || fallbackMessage?.skinAnalysis || null;
    const skinSummaryVal = skinAnalysisVal
      ? summarizeSkin(skinAnalysisVal)
      : fallbackMessage?.skinSummary || null;
    const uploadMetadataVal = skinAnalysisVal
      ? getUploadedImageMetadata(skinAnalysisVal)
      : fallbackMessage?.uploadMetadata || null;
    const safetyTriageVal = isRecord(meta.safetyTriage)
      ? (meta.safetyTriage as JsonRecord)
      : fallbackMessage?.safetyTriage || null;
    const recommendationGroundingVal = isRecord(meta.recommendationGrounding)
      ? (meta.recommendationGrounding as JsonRecord)
      : fallbackMessage?.recommendationGrounding || null;
    const productEvidenceVal = Array.isArray(meta.productEvidence)
      ? (meta.productEvidence as ProductEvidence[])
      : fallbackMessage?.productEvidence || null;
    const reportVal = isRecord(meta.report)
      ? (meta.report as JsonRecord)
      : fallbackMessage?.report || null;
    const traceVal = isRecord(meta.actionTrace || meta.trace)
      ? ((meta.actionTrace || meta.trace) as JsonRecord)
      : fallbackMessage?.trace || null;
    const personalizationVal = meta.personalization as JsonRecord | undefined;
    const personalizationActiveVal =
      (recommendationGroundingVal?.personalizationUsed === true) ||
      Boolean(personalizationVal?.used) ||
      fallbackMessage?.personalizationActive;
    const metaPendingAction = isRecord(meta.pendingAction) ? meta.pendingAction : null;
    const pendingActionVal = isRenderablePendingAction(metaPendingAction)
      ? metaPendingAction
      : isRenderablePendingAction(fallbackMessage?.pendingAction)
      ? fallbackMessage?.pendingAction
      : null;

    return {
      ...fallbackMessage,
      id: String(savedMessage.id || savedMessage._id),
      role: "assistant",
      content: savedMessage.content || fallbackMessage?.content || "",
      metadata: meta,
      createdAt: savedMessage.createdAt,
      orders: (meta.orders as OrderSummary[] | undefined) || fallbackMessage?.orders,
      skinAnalysis: skinAnalysisVal,
      skinSummary: skinSummaryVal,
      uploadMetadata: uploadMetadataVal,
      safetyTriage: safetyTriageVal,
      recommendationGrounding: recommendationGroundingVal,
      productEvidence: productEvidenceVal,
      report: reportVal,
      trace: traceVal,
      personalizationActive: personalizationActiveVal,
      pendingAction: pendingActionVal,
      attachments: dedupeAttachments([
        ...(Array.isArray(fallbackMessage?.attachments) ? fallbackMessage.attachments : []),
        ...(Array.isArray(savedMessage.attachments) ? savedMessage.attachments : []),
      ]),
      xaiImageFile: fallbackMessage?.xaiImageFile ?? sessionImageFile ?? null,
    };
  }

  function handleAssistantUiActions(message: ChatMessage) {
    const attachments = dedupeAttachments(message.attachments ?? []);
    if (attachments.some((att) => att?.type === "ui_action" && att.action === "open_report_history")) {
      setActivePanel("reports");
      loadReports().catch(() => {});
    }
  }

  function updatePendingActionStatusInMessages(
    messages: ChatMessage[],
    actionId: string,
    status: "executed" | "declined",
  ): ChatMessage[] {
    return messages.map((m) => {
      const nextAttachments = dedupeAttachments(m.attachments ?? []).map((attachment) => {
        if (attachment?.type !== "cart_confirmation") return attachment;
        return getCartAttachmentActionId(attachment) === actionId
          ? { ...attachment, status }
          : attachment;
      });

      if (m.pendingAction && m.pendingAction.id === actionId) {
        return {
          ...m,
          pendingAction: { ...m.pendingAction, status },
          attachments: nextAttachments,
        };
      }

      return {
        ...m,
        attachments: nextAttachments,
      };
    });
  }

  async function sendMessage() {
    const text = input.trim();
    if ((!text && !imageFile) || isStreaming) return;

    hasFinalEventRef.current = false;
    isRecoveringRef.current = false;

    const hasImage = Boolean(imageFile);
    if (hasImage && !(imageFile instanceof File)) {
      toast.error("The selected image file was lost before upload. Please select the image again.");
      return;
    }

    const sessionImageFile = imageFile;
    const requestStartedAt = Date.now();
    setInput("");
    resetTranscript();
    lastTranscriptRef.current = "";
    let hasCompletedAnalysis = false;
    let currentConvId = conversationId;

    pendingUploadRef.current = {
      conversationId: conversationId,
      startedAt: new Date(requestStartedAt),
    };
    conversationIdRef.current = conversationId;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text || "Please analyze this image.",
      imageMetadata: imageFile
        ? {
            fileName: imageFile.name,
            mimeType: imageFile.type,
            fileSize: imageFile.size,
            uploadTimestamp: uploadTimestamp ?? new Date().toISOString(),
            frontendStorageStatus: "object_url_preview_only_revoked",
            inputQuality: qualityResult,
          }
        : undefined,
    };
    const currentRequestId = crypto.randomUUID();
    const assistantMsgId = crypto.randomUUID();
    pendingRequestRef.current = {
      requestId: currentRequestId,
      conversationId,
      tempAssistantId: assistantMsgId,
      startedAt: requestStartedAt,
      hasFinalEvent: false,
      isRecovering: false,
    };
    
    setPendingAssistant({
      tempId: assistantMsgId,
      requestId: currentRequestId,
      stage: sessionImageFile ? "checking_quality" : "thinking",
      streamBuffer: "",
      revealMode: "thinking",
      finalMessage: null,
    });

    setMessages((prev) =>
      mergeSanitizedMessages(
        sessionImageFile
          ? prev.filter((message) => !isGenericImageAnalysisFailureMessage(message))
          : prev,
        [userMsg],
      ),
    );
    scrollToBottom("auto");
    setAssistantStage(sessionImageFile ? "checking_quality" : "thinking");

    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);
    if (sessionImageFile) {
      setCurrentAnalysisImageFile(sessionImageFile);
      setAnalysisStatus("Uploading and analyzing");
    }

    try {
      const form = new FormData();
      form.append("message", text || (sessionImageFile ? "Please analyze this image." : "Analyze my skin and recommend products."));
      form.append("preferredLanguage", getGlobalLocale());
      if (conversationId) form.append("conversationId", conversationId);
      if (sessionImageFile) {
        if (sessionImageFile instanceof File) {
          form.append("image", sessionImageFile, sessionImageFile.name);
        } else {
          throw new Error("IMAGE_FILE_MISSING_BEFORE_SUBMIT");
        }
      }
      if (sessionImageFile && qualityResult) {
        form.append("inputQuality", JSON.stringify(qualityResult));
      }

      if (process.env.NODE_ENV !== "production") {
        console.log("[chat-submit] formData keys", Array.from(form.keys()));
      }

      const res = await fetch(`${BACKEND_URL}/api/chat`, {
        method: "POST",
        credentials: "include",
        headers: AUTH_HEADERS,
        body: form,
        signal: controller.signal,
      });
      if (!res.ok) {
        let errMsg = "Connection issue detected. Please make sure the backend is running and try again.";
        try {
          const text = await res.text();
          const parsed = JSON.parse(text);
          if (parsed && typeof parsed === "object") {
            errMsg = parsed.message || parsed.error?.message || parsed.error || errMsg;
          }
        } catch (_) {}
        throw new Error(errMsg);
      }
      if (!res.body) throw new Error("No response body");

      for await (const ev of parseSSE(res.body)) {
        if (pendingRequestRef.current?.requestId !== currentRequestId) {
          break;
        }
        if (ev.event === "conversation") {
          const payload = JSON.parse(ev.data) as { conversationId: string; userMessageId?: string };
          if (payload.conversationId) {
            currentConvId = payload.conversationId;
            conversationIdRef.current = payload.conversationId;
            if (pendingUploadRef.current) {
              pendingUploadRef.current.conversationId = payload.conversationId;
            }
            if (pendingRequestRef.current?.requestId === currentRequestId) {
              pendingRequestRef.current.conversationId = payload.conversationId;
            }
            setConversationId(payload.conversationId);
            if (typeof window !== "undefined") {
              const url = new URL(window.location.href);
              if (url.searchParams.get("conversationId") !== payload.conversationId) {
                url.searchParams.set("conversationId", payload.conversationId);
                window.history.replaceState({}, "", url.toString());
              }
            }
            loadConversations().catch(() => {});
          }
        }
        if (ev.event === "progress") {
          try {
            const payload = JSON.parse(ev.data) as { stage: AssistantStage };
            if (payload.stage) {
              setAssistantStage(payload.stage);
              setPendingAssistant((prev) => {
                if (!prev || prev.requestId !== currentRequestId) return prev;
                return { ...prev, stage: payload.stage };
              });
            }
          } catch (e) {}
          continue;
        }
        if (ev.event === "heartbeat" || ev.event === "recovery_status" || ev.event === "recovered") {
          continue;
        }
        if (ev.event === "skin") {
          const payload = JSON.parse(ev.data) as { skinAnalysis?: unknown };
          if (payload.skinAnalysis) {
            hasCompletedAnalysis = true;
            const skinAnalysisVal = payload.skinAnalysis;
            const skinSummaryVal = summarizeSkin(skinAnalysisVal);
            const uploadMetadataVal = getUploadedImageMetadata(skinAnalysisVal);

            setPendingAssistant((prev) => {
              if (!prev || prev.requestId !== currentRequestId) return prev;
              const existingFinal = prev.finalMessage || {
                id: prev.tempId,
                tempId: prev.tempId,
                role: "assistant",
                content: "",
                xaiImageFile: sessionImageFile,
              };
              return {
                ...prev,
                finalMessage: {
                  ...existingFinal,
                  skinAnalysis: skinAnalysisVal,
                  skinSummary: skinSummaryVal,
                  uploadMetadata: uploadMetadataVal,
                  xaiImageFile: sessionImageFile,
                },
              };
            });

            setSkinAnalysis(payload.skinAnalysis);
            setSkinSummary(summarizeSkin(payload.skinAnalysis));
            setLatestUploadMetadata(getUploadedImageMetadata(payload.skinAnalysis));
            setAnalysisStatus("Analysis complete");
          }
        }
        if (ev.event === "token") {
          const payload = JSON.parse(ev.data) as { delta: string };
          const el = scrollContainerRef.current;
          const wasNear = el ? isUserNearBottom(el) : true;

          setPendingAssistant((prev) => {
            if (!prev || prev.requestId !== currentRequestId) return prev;
            const newBuffer = prev.streamBuffer + payload.delta;
            const minChars = 24;
            const newMode = (prev.revealMode === "thinking" && newBuffer.length >= minChars)
              ? "streaming"
              : prev.revealMode;
            return {
              ...prev,
              streamBuffer: newBuffer,
              revealMode: newMode,
            };
          });

          if (wasNear) {
            scrollToBottom("auto");
          }
        }
        if (ev.event === "metadata") {
          const payload = JSON.parse(ev.data) as JsonRecord;
          const el = scrollContainerRef.current;
          const wasNear = el ? isUserNearBottom(el) : true;

          const skinAnalysisVal = payload.skinAnalysis || null;
          const skinSummaryVal = skinAnalysisVal ? summarizeSkin(skinAnalysisVal) : null;
          const uploadMetadataVal = skinAnalysisVal ? getUploadedImageMetadata(skinAnalysisVal) : null;
          const safetyTriageVal = isRecord(payload.safetyTriage) ? payload.safetyTriage : null;
          const recommendationGroundingVal = isRecord(payload.recommendationGrounding) ? payload.recommendationGrounding : null;
          const productEvidenceVal = Array.isArray(payload.productEvidence) ? (payload.productEvidence as ProductEvidence[]) : null;
          const reportVal = isRecord(payload.report) ? payload.report : null;
          const traceVal = isRecord(payload.actionTrace) ? payload.actionTrace : null;
          const personalizationVal = payload.personalization as JsonRecord | undefined;
          const personalizationActiveVal = (recommendationGroundingVal?.personalizationUsed === true) || Boolean(personalizationVal?.used);
          const pendingActionVal = isRecord(payload.pendingAction) ? payload.pendingAction : null;

          setPendingAssistant((prev) => {
            if (!prev || prev.requestId !== currentRequestId) return prev;
            const existingFinal = prev.finalMessage || {
              id: prev.tempId,
              tempId: prev.tempId,
              role: "assistant",
              content: "",
              xaiImageFile: sessionImageFile,
            };
            return {
              ...prev,
              finalMessage: {
                ...existingFinal,
                orders: Array.isArray(payload.orders) ? (payload.orders as OrderSummary[]) : existingFinal.orders,
                skinAnalysis: skinAnalysisVal || existingFinal.skinAnalysis,
                skinSummary: skinSummaryVal || existingFinal.skinSummary,
                uploadMetadata: uploadMetadataVal || existingFinal.uploadMetadata,
                safetyTriage: safetyTriageVal || existingFinal.safetyTriage,
                recommendationGrounding: recommendationGroundingVal || existingFinal.recommendationGrounding,
                productEvidence: productEvidenceVal || existingFinal.productEvidence,
                report: reportVal || existingFinal.report,
                trace: traceVal || existingFinal.trace,
                personalizationActive: personalizationActiveVal || existingFinal.personalizationActive,
                pendingAction: pendingActionVal || existingFinal.pendingAction,
                xaiImageFile: existingFinal.xaiImageFile ?? sessionImageFile,
              },
            };
          });

          if (typeof payload.conversationId === "string") {
            conversationIdRef.current = payload.conversationId;
            if (pendingRequestRef.current?.requestId === currentRequestId) {
              pendingRequestRef.current.conversationId = payload.conversationId;
            }
            setConversationId(payload.conversationId);
          }
          if (payload.skinAnalysis) {
            setSkinAnalysis(payload.skinAnalysis);
            setSkinSummary(summarizeSkin(payload.skinAnalysis));
            setLatestUploadMetadata(getUploadedImageMetadata(payload.skinAnalysis));
            setAnalysisStatus("Analysis complete");
            hasCompletedAnalysis = true;
          }
          if (isRecord(payload.safetyTriage)) setSafetyTriage(payload.safetyTriage);
          if (isRecord(payload.recommendationGrounding)) setRecommendationGrounding(payload.recommendationGrounding);
          if (Array.isArray(payload.productEvidence)) setProductEvidence(payload.productEvidence as ProductEvidence[]);
          if (isRecord(payload.actionTrace)) {
            setActionTrace(payload.actionTrace);
            setLatestTrace(payload.actionTrace);
          }
          if (isRecord(payload.cart)) setCart(payload.cart);
          if (isRecord(payload.checkoutSession)) setCheckoutSession(payload.checkoutSession);
          if (payload.order === null || isRecord(payload.order)) setOrder(payload.order);
          if (isRecord(payload.report)) setReport(payload.report);
          if (Array.isArray(payload.reports)) setReports(payload.reports.filter(isRecord));
          if (typeof payload.pdfUrl === "string") toast.message(`PDF available: ${payload.pdfUrl}`);
          loadConversations().catch(() => {});

          if (wasNear) {
            scrollToBottom("smooth");
          }
        }
        if (ev.event === "final") {
          hasFinalEventRef.current = true;
          if (pendingRequestRef.current) {
            pendingRequestRef.current.hasFinalEvent = true;
          }
          const payload = JSON.parse(ev.data) as {
            type: "final";
            conversationId: string;
            message: {
              id: string;
              role: "assistant";
              content: string;
              createdAt?: string;
              attachments?: any[];
              metadata?: JsonRecord;
            };
          };
          if (payload.message) {
            const msg = payload.message;
            if (payload.conversationId) {
              currentConvId = payload.conversationId;
              conversationIdRef.current = payload.conversationId;
              if (pendingRequestRef.current?.requestId === currentRequestId) {
                pendingRequestRef.current.conversationId = payload.conversationId;
              }
              setConversationId(payload.conversationId);
            }
            if (isHiddenPatientDebugMessage(msg) || isGenericImageAnalysisFailureMessage(msg)) {
              continue;
            }
            const finalChatMessage = buildAssistantChatMessage(msg, undefined, sessionImageFile);
            handleAssistantUiActions(finalChatMessage);

            setPendingAssistant((prev) => {
              if (!prev || prev.requestId !== currentRequestId) return prev;

              const mergedFinal: ChatMessage = {
                ...finalChatMessage,
                orders: prev.finalMessage?.orders || finalChatMessage.orders,
                skinAnalysis: prev.finalMessage?.skinAnalysis || finalChatMessage.skinAnalysis,
                skinSummary: prev.finalMessage?.skinSummary || finalChatMessage.skinSummary,
                uploadMetadata: prev.finalMessage?.uploadMetadata || finalChatMessage.uploadMetadata,
                safetyTriage: prev.finalMessage?.safetyTriage || finalChatMessage.safetyTriage,
                recommendationGrounding: prev.finalMessage?.recommendationGrounding || finalChatMessage.recommendationGrounding,
                productEvidence: prev.finalMessage?.productEvidence || finalChatMessage.productEvidence,
                report: prev.finalMessage?.report || finalChatMessage.report,
                trace: prev.finalMessage?.trace || finalChatMessage.trace,
                personalizationActive: prev.finalMessage?.personalizationActive || finalChatMessage.personalizationActive,
                pendingAction: prev.finalMessage?.pendingAction || finalChatMessage.pendingAction,
                xaiImageFile: prev.finalMessage?.xaiImageFile ?? finalChatMessage.xaiImageFile ?? sessionImageFile,
              };

              const minChars = 24;
              const shouldReveal = prev.streamBuffer.length < minChars;

              if (!shouldReveal) {
                // If token streams were already visible in real-time, skip typewriter animation
                queueMicrotask(() => {
                  setMessages((prevMsgs) =>
                    removeFalseGenericImageFailures(
                      sanitizeMessageState(mergeSanitizedMessages(prevMsgs, [mergedFinal]))
                    )
                  );
                  setPendingAssistant(null);
                });
                return {
                  ...prev,
                  finalMessage: mergedFinal,
                  revealMode: "done",
                };
              } else {
                return {
                  ...prev,
                  finalMessage: mergedFinal,
                  revealMode: "revealing",
                };
              }
            });

            if (finalChatMessage.skinAnalysis) {
              hasCompletedAnalysis = true;
              setSkinAnalysis(finalChatMessage.skinAnalysis);
              setSkinSummary(finalChatMessage.skinSummary || null);
              setLatestUploadMetadata(finalChatMessage.uploadMetadata || null);
              setAnalysisStatus("Analysis complete");
            }
            if (finalChatMessage.safetyTriage) setSafetyTriage(finalChatMessage.safetyTriage);
            if (finalChatMessage.recommendationGrounding) setRecommendationGrounding(finalChatMessage.recommendationGrounding);
            if (finalChatMessage.productEvidence) setProductEvidence(finalChatMessage.productEvidence);
            if (finalChatMessage.report) setReport(finalChatMessage.report);
            if (finalChatMessage.trace) {
              setActionTrace(finalChatMessage.trace);
              setLatestTrace(finalChatMessage.trace);
            }
          }
        }
        if (ev.event === "error") {
          const payload = JSON.parse(ev.data) as { error?: string };
          throw new Error(payload.error || "Agent error");
        }
        if (ev.event === "done") break;
      }

      await Promise.allSettled([loadCart(), loadReports(), loadLatestOrder(), loadLatestTrace()]);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;

      if (pendingRequestRef.current?.hasFinalEvent || hasFinalEventRef.current) {
        // Stream completed successfully with final event, ignore network close
        return;
      }

      if (pendingRequestRef.current?.requestId !== currentRequestId) {
        return;
      }

      if (pendingRequestRef.current?.isRecovering || isRecoveringRef.current) {
        return;
      }

      if (pendingRequestRef.current) {
        pendingRequestRef.current.isRecovering = true;
      }
      isRecoveringRef.current = true;
      setAssistantStage("recovering");

      let routeConvId: string | null = null;
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        routeConvId = url.searchParams.get("conversationId");
      }

      let safeLatestConversationId: string | null = null;
      if (conversations && conversations.length > 0) {
        const latest = conversations[0];
        const latestUpdatedAt = latest.updatedAt ? new Date(latest.updatedAt).getTime() : 0;
        if (Number.isFinite(latestUpdatedAt) && latestUpdatedAt >= requestStartedAt - 5000) {
          safeLatestConversationId = latest.id || (latest as any)._id || null;
        }
      }

      const candidateConvIds = Array.from(
        new Set(
          [
            conversationIdRef.current,
            routeConvId,
            currentConvId,
            pendingRequestRef.current?.conversationId,
            pendingUploadRef.current?.conversationId,
            conversationId,
            safeLatestConversationId,
          ].filter((id): id is string => Boolean(id)),
        ),
      );

      let recoveredMsg: any = null;
      let recoveredConvId: string | null = null;
      try {
        for (const targetConvId of candidateConvIds) {
          recoveredMsg = await recoverSavedAssistantAfterImageUpload({
            conversationId: targetConvId,
            requestStartedAt,
            tempAssistantId: assistantMsgId,
            clientRequestId: currentRequestId,
            userMessageId: String(userMsg.id),
          });
          if (recoveredMsg) {
            recoveredConvId = targetConvId;
            break;
          }
        }
      } finally {
        if (pendingRequestRef.current) {
          pendingRequestRef.current.isRecovering = false;
        }
        isRecoveringRef.current = false;
      }

      if (pendingRequestRef.current?.requestId !== currentRequestId) {
        return;
      }

      if (recoveredMsg) {
        if (recoveredConvId) {
          conversationIdRef.current = recoveredConvId;
          if (pendingRequestRef.current?.requestId === currentRequestId) {
            pendingRequestRef.current.conversationId = recoveredConvId;
          }
          setConversationId(recoveredConvId);
        }
        const recoveredChatMessage = buildAssistantChatMessage(recoveredMsg, undefined, sessionImageFile);
        handleAssistantUiActions(recoveredChatMessage);

        setPendingAssistant((prev) => {
          if (!prev || prev.requestId !== currentRequestId) return prev;
          return {
            ...prev,
            finalMessage: recoveredChatMessage,
            revealMode: "revealing",
          };
        });

        if (recoveredChatMessage.skinAnalysis) {
          hasCompletedAnalysis = true;
          setSkinAnalysis(recoveredChatMessage.skinAnalysis);
          setSkinSummary(recoveredChatMessage.skinSummary || null);
          setLatestUploadMetadata(recoveredChatMessage.uploadMetadata || null);
          setAnalysisStatus("Analysis complete");
        }
        if (recoveredChatMessage.safetyTriage) setSafetyTriage(recoveredChatMessage.safetyTriage);
        if (recoveredChatMessage.recommendationGrounding) setRecommendationGrounding(recoveredChatMessage.recommendationGrounding);
        if (recoveredChatMessage.productEvidence) setProductEvidence(recoveredChatMessage.productEvidence);
        if (recoveredChatMessage.report) setReport(recoveredChatMessage.report);
        if (recoveredChatMessage.trace) {
          setActionTrace(recoveredChatMessage.trace);
          setLatestTrace(recoveredChatMessage.trace);
        }

        await Promise.allSettled([loadCart(), loadReports(), loadLatestOrder(), loadLatestTrace()]);
      } else {
        if (viewMode === "expert") {
          toast.error(`NetworkError during SSE stream; recovery attempted. Original error: ${e instanceof Error ? e.message : String(e)}`);
        } else {
          toast.error("The connection was interrupted before the response finished. Please try again.");
        }
        const fallbackContent = sessionImageFile
          ? GENERIC_IMAGE_ANALYSIS_FAILURE_TEXT
          : "The request could not be completed. The connection was interrupted.";
        
        const fallbackMessage: ChatMessage = {
          id: assistantMsgId,
          tempId: assistantMsgId,
          role: "assistant",
          content: fallbackContent,
          xaiImageFile: sessionImageFile,
        };

        setMessages((prev) =>
          removeFalseGenericImageFailures(
            sanitizeMessageState(mergeSanitizedMessages(prev, [fallbackMessage]))
          )
        );
        setPendingAssistant(null);
      }
    } finally {
      if (pendingRequestRef.current?.requestId === currentRequestId) {
        setIsStreaming(false);
        setAssistantStage(null);
        abortRef.current = null;
        setImageFile(null);
        setUploadTimestamp(null);
        setAnalysisStatus(hasCompletedAnalysis ? "Analysis complete" : "Idle");
      }
    }
  }

  async function addRecommendedProductToCart(evidence: ProductEvidence) {
    setAddingProductId(evidence.productId);
    try {
      const { createPendingAgentAction } = await import("@/lib/agent-actions");
      const res = await createPendingAgentAction({
        actionType: "cart_add_item",
        productId: evidence.productId,
        productSlug: evidence.productSlug,
        quantity: 1,
        source: "product_card",
      });

      setMessages((prev) => mergeSanitizedMessages(prev, [
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "I found this product. Please confirm before I update your cart.",
          pendingAction: res.pendingAction,
        },
      ]));
      scrollToBottom("smooth");
    } catch (e) {
      toast.error(String(e));
    } finally {
      setAddingProductId(null);
    }
  }

  function stop() {
    abortRef.current?.abort();
    setPendingAssistant(null);
  }

  async function toggleMic() {
    if (!browserSupportsSpeechRecognition) {
      toast.error("Speech recognition is not supported in this browser.");
      return;
    }

    if (listening) {
      SpeechRecognition.stopListening();
      return;
    }

    resetTranscript();
    lastTranscriptRef.current = "";
    try {
      await SpeechRecognition.startListening({
        continuous: true,
        language: "en-US",
      });
    } catch (e) {
      toast.error(`Could not start mic: ${String(e)}`);
    }
  }

  async function generateReport() {
    if (!skinAnalysis || !isReportableSkinSummary(skinSummary)) {
      setMessages((prev) => mergeSanitizedMessages(prev, [
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: skinSummary
            ? "The last analysis did not produce enough usable visual results for a report. Please upload a clearer facial image and run analysis again."
            : "Please upload a facial image or run skin analysis first.",
        },
      ]));
      return;
    }
    try {
      const json = await apiFetch<{ report: JsonRecord; actionTrace?: JsonRecord }>(
        "/api/reports",
        {
          method: "POST",
          json: {
            conversationId: conversationId ?? undefined,
            skinAnalysis,
            uploadMetadata:
              latestUploadMetadata ??
              getUploadedImageMetadata(skinAnalysis) ??
              (uploadTimestamp
                ? {
                    uploadTimestamp,
                    frontendStorageStatus: "object_url_preview_only_revoked",
                  }
                : undefined),
          },
        },
      );
      setReport(json.report);
      if (json.actionTrace) {
        setActionTrace(json.actionTrace);
        setLatestTrace(json.actionTrace);
      }
      await Promise.allSettled([loadReports(), loadReportTrends()]);
      setActivePanel("reports");
      setMessages((prev) => mergeSanitizedMessages(prev, [
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: json.report.reportMode === "uncertain_visual_support_report"
            ? "The last analysis was uncertain, so I generated a conservative non-diagnostic support report instead of a severity-specific report."
            : [
                "Report generated.",
                `Report ID: ${String(json.report.reportId ?? "unknown")}`,
                `Report hash: ${String(json.report.reportHash ?? "unknown")}`,
              ].join("\n"),
          report: json.report,
        },
      ]));
      toast.success("Report generated in MongoDB.");
    } catch (e) {
      toast.error(String(e));
    }
  }

  async function savePreferenceProfile(nextPreferences: JsonRecord) {
    try {
      const json = await savePreferences(nextPreferences);
      setPreferences(json.preferences ?? null);
      toast.success("Preferences saved.");
    } catch (e) {
      toast.error(String(e));
    }
  }

  async function deletePreferenceProfile() {
    try {
      const json = await deletePreferences();
      setPreferences(json.preferences);
      setConfirmDeletePreferencesOpen(false);
      toast.success("Preferences deleted.");
    } catch (e) {
      toast.error(String(e));
    }
  }

  async function addRoutineToCart() {
    setConfirmRoutineOpen(false);
    if (!productEvidence.length) return;
    try {
      for (const item of productEvidence) {
        await apiFetch<{ cart: JsonRecord }>("/api/cart/items", {
          method: "POST",
          json: { productId: item.productId, quantity: 1 },
        });
      }
      await loadCart();
      setAddedProductIds((prev) => {
        const next = new Set(prev);
        productEvidence.forEach((item) => next.add(item.productId));
        return next;
      });
      setMessages((prev) => mergeSanitizedMessages(prev, [
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: `Added supportive routine to cart after confirmation.\nProducts: ${productEvidence.map((item) => item.productName).join(", ")}`,
        },
      ]));
      toast.success("Routine products added to cart.");
    } catch (e) {
      toast.error(String(e));
    }
  }

  async function updateCartQuantity(productId: string, quantity: number) {
    try {
      const json = await apiFetch<{ cart: JsonRecord }>(
        `/api/cart/items/${encodeURIComponent(productId)}`,
        { method: "PATCH", json: { quantity } },
      );
      setCart(json.cart);
    } catch (e) {
      toast.error(String(e));
    }
  }

  async function removeCartItem(productId: string) {
    try {
      const json = await apiFetch<{ cart: JsonRecord }>(
        `/api/cart/items/${encodeURIComponent(productId)}`,
        { method: "DELETE" },
      );
      setCart(json.cart);
    } catch (e) {
      toast.error(String(e));
    }
  }

  async function clearCart() {
    try {
      const json = await apiFetch<{ cart: JsonRecord }>("/api/cart", {
        method: "DELETE",
      });
      setCart(json.cart);
    } catch (e) {
      toast.error(String(e));
    }
  }

  async function prepareCheckoutAction() {
    try {
      const json = await apiFetch<{ checkoutSession: JsonRecord; cart: JsonRecord; actionTrace?: JsonRecord }>(
        "/api/checkout/prepare",
        { method: "POST", json: {} },
      );
      setCheckoutSession(json.checkoutSession);
      setCart(json.cart);
      if (json.actionTrace) setActionTrace(json.actionTrace);
      setCheckoutFlags({
        confirmCheckout: false,
        acceptNonMedicalDisclaimer: false,
        acceptSandboxCheckout: false,
      });
    } catch (e) {
      toast.error(String(e));
    }
  }

  async function confirmCheckoutAction() {
    if (typeof checkoutSession?.id !== "string") return;
    try {
      const json = await apiFetch<{ checkoutSession: JsonRecord; order: JsonRecord; actionTrace?: JsonRecord }>(
        "/api/checkout/confirm",
        {
          method: "POST",
          json: {
            checkoutSessionId: checkoutSession.id,
            ...checkoutFlags,
          },
        },
      );
      setCheckoutSession(json.checkoutSession);
      setOrder(json.order);
      await loadOrders();
      if (json.actionTrace) setActionTrace(json.actionTrace);
      await loadCart();
      toast.success("Sandbox order created.");
    } catch (e) {
      toast.error(String(e));
    }
  }

  const cartItemCount = getCartItemCount(cart);

  function togglePanel(panel: ChatPanelKey) {
    setActivePanel((current) => (current === panel ? null : panel));
  }

  function handleFollowUpAction(action: string, context?: { reportId?: string }) {
    if (action === "generate_report") generateReport();
    if (action === "quick_look_report") {
      const rid = context?.reportId || report?.reportId;
      if (typeof rid === "string") openReportQuickLook(rid);
    }
    if (action === "open_reports") setActivePanel("reports");
    if (action === "open_orders") setActivePanel("orders");
    if (action === "routine") setConfirmRoutineOpen(true);
  }

  async function handleApprovedPendingAction(actionId: string, result: any) {
    setMessages((prev) => {
      const updated = updatePendingActionStatusInMessages(prev, actionId, "executed");
      return mergeSanitizedMessages(updated, [
        {
          id: crypto.randomUUID(),
          role: "assistant" as const,
          content: `Added to cart successfully.\n${result.productName} × ${result.quantity}\nCart subtotal: $${result.cart.subtotal.toFixed(2)}`,
        },
      ]);
    });

    if (result.cart) {
      setCart(result.cart);
    }
    
    if (result.productName) {
      const matched = productEvidence.find(p => p.productName === result.productName);
      if (matched) {
        setAddedProductIds((prev) => new Set(prev).add(matched.productId));
      }
    }

    scrollToBottom("smooth");
  }

  async function handleDeclinedPendingAction(actionId: string) {
    setMessages((prev) => {
      const updated = updatePendingActionStatusInMessages(prev, actionId, "declined");
      return mergeSanitizedMessages(updated, [
        {
          id: crypto.randomUUID(),
          role: "assistant" as const,
          content: "No problem. I did not change your cart.",
        },
      ]);
    });
    scrollToBottom("smooth");
  }

  const handleToggleDeveloperTrace = React.useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const wasNear = isUserNearBottom(el);
    requestAnimationFrame(() => {
      if (wasNear) {
        scrollToBottom("auto");
      }
    });
  }, [isUserNearBottom, scrollToBottom]);

  const handleRevealComplete = React.useCallback((finalMsg: ChatMessage) => {
    setMessages((prev) =>
      removeFalseGenericImageFailures(
        sanitizeMessageState(mergeSanitizedMessages(prev, [finalMsg]))
      )
    );
    setPendingAssistant(null);
  }, []);

  return (
    <ProtectedRoute>
    <AppShell>
      <TopGlassNav
        activePanel={activePanel}
        cartItemCount={cartItemCount}
        hasSkinAnalysis={isReportableSkinSummary(skinSummary)}
        theme={theme}
        onToggleSidebar={() => setSidebarOpen((x) => !x)}
        onNewChat={startNewChat}
        onTogglePanel={togglePanel}
        unreadNotificationsCount={unreadNotificationsCount}
        onToggleTheme={() => setTheme((x) => (x === "dark" ? "light" : "dark"))}
        onGenerateReport={generateReport}
        user={auth.user}
        demoMode={auth.demoMode}
        onLogout={() => auth.logout().catch((e) => toast.error(String(e)))}
      />
      <div className="flex min-h-0 flex-1 overflow-hidden">
          <CollapsibleSidebar
            open={sidebarOpen}
            conversations={conversations}
            activeConversationId={conversationId}
            showAdminLinks={!auth.demoMode && isAdminUser(auth.user)}
            search={chatSearch}
            renamingId={renamingId}
            renameValue={renameValue}
          onSearchChange={setChatSearch}
          onNewChat={startNewChat}
          onOpenConversation={(id) => openConversation(id).catch((e) => toast.error(String(e)))}
          onRenameStart={(conversation) => {
            setRenamingId(conversation.id);
            setRenameValue(conversation.title);
          }}
          onRenameValueChange={setRenameValue}
          onRenameSave={renameConversation}
          onRenameCancel={() => {
            setRenamingId(null);
            setRenameValue("");
          }}
        />

        <main className="flex min-w-0 flex-1 flex-col overflow-hidden pb-16 md:pb-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            disabled={isStreaming}
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0] || null;
              if (!f) {
                setImageFile(null);
                setCurrentAnalysisImageFile(null);
                setQualityResult(null);
                return;
              }

              // Reset previous analysis, error, and report states before new processing begins
              setImageFile(null);
              setCurrentAnalysisImageFile(null);
              setQualityResult(null);
              setSkinAnalysis(null);
              setSkinSummary(null);
              setLatestUploadMetadata(null);
              setSafetyTriage(null);
              setRecommendationGrounding(null);
              setProductEvidence([]);
              setReport(null);
              setActionTrace(null);
              setLatestTrace(null);
              setAssistantStage(null);

              try {
                setAnalysisStatus("Assessing image quality");
                toast.message("Running quality checks...");
                const cropped = await cropFaceFromImage(f);
                if (!cropped) {
                  setImageFile(null);
                  setCurrentAnalysisImageFile(null);
                  setUploadTimestamp(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                  setAnalysisStatus("Validation failed");
                  return;
                }
                setImageFile(cropped);
                setCurrentAnalysisImageFile(null);
                setUploadTimestamp(new Date().toISOString());
                setAnalysisStatus("Ready to analyze");
              } catch (err) {
                toast.error(`Face processing failed: ${err instanceof Error ? err.message : String(err)}`);
                setImageFile(null);
                setCurrentAnalysisImageFile(null);
                setUploadTimestamp(null);
                setQualityResult(null);
                if (fileInputRef.current) fileInputRef.current.value = "";
                setAnalysisStatus("Face processing failed");
              }
            }}
          />

          <ChatWorkspace
            viewMode={viewMode}
            onToggleViewMode={handleToggleViewMode}
            messages={messages}
            isStreaming={isStreaming}
            assistantStage={assistantStage}
            pendingAssistant={pendingAssistant}
            onRevealComplete={handleRevealComplete}
            skinSummary={skinSummary}
            uploadMetadata={latestUploadMetadata}
            safetyTriage={safetyTriage}
            recommendationGrounding={recommendationGrounding}
            productEvidence={productEvidence}
            addingProductId={addingProductId}
            addedProductIds={addedProductIds}
            comparedProductIds={comparedProductIds}
            report={report}
            trace={latestTrace ?? actionTrace}
            personalizationActive={recommendationGrounding?.personalizationUsed === true || Boolean(preferences)}
            messagesEndRef={messagesEndRef}
            scrollContainerRef={scrollContainerRef}
            onToggleDeveloperTrace={handleToggleDeveloperTrace}
            onStartScan={() => fileInputRef.current?.click()}
            onAskQuestion={() => setInput("Analyze my skin and suggest a safe routine.")}
            onGenerateReport={generateReport}
            onQuickLookReport={openReportQuickLook}
            onOpenFullReport={openFullReport}
            onOpenReports={() => setActivePanel("reports")}
            onOpenPreferences={() => setActivePanel("preferences")}
            onFollowUpPrompt={setInput}
            onFollowUpAction={handleFollowUpAction}
            onApprovedPendingAction={handleApprovedPendingAction}
            onDeclinedPendingAction={handleDeclinedPendingAction}
            onAddRoutineToCart={() => setConfirmRoutineOpen(true)}
            onAddToCart={addRecommendedProductToCart}
            onCompare={(item) =>
              setComparedProductIds((prev) =>
                prev.includes(item.productId)
                  ? prev.filter((id) => id !== item.productId)
                  : [...prev, item.productId].slice(-5),
              )
            }
            onReviewSummary={(item) =>
              setInput(`Summarize reviews for ${item.productSlug ?? item.productId}.`)
            }
          />

          {!isNearBottom && messages.length > 0 && (
            <button
              onClick={() => scrollToBottom("smooth")}
              className="absolute bottom-28 left-1/2 z-30 -translate-x-1/2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-teal-600 shadow-lg shadow-slate-200/50 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-teal-400 dark:shadow-none flex items-center gap-1.5 transition-all duration-300"
            >
              <span>Scroll to latest</span>
              <span>↓</span>
            </button>
          )}

          <ChatComposer
            input={input}
            imageFile={imageFile}
            imagePreviewUrl={imagePreviewUrl}
            uploadTimestamp={uploadTimestamp}
            analysisStatus={analysisStatus}
            qualityResult={qualityResult}
            isStreaming={isStreaming}
            listening={listening}
            onInputChange={setInput}
            onSend={sendMessage}
            onStop={stop}
            onToggleMic={toggleMic}
            onUpload={() => fileInputRef.current?.click()}
            onStartCamera={() => setIsCameraOpen(true)}
            onGenerateReport={generateReport}
            onOpenPanel={setActivePanel}
            canOpenAgentOps={!auth.demoMode && (isAdminUser(auth.user) || auth.user?.role === "researcher")}
            onRemoveImage={() => {
              setImageFile(null);
              setCurrentAnalysisImageFile(null);
              setUploadTimestamp(null);
              setQualityResult(null);
              if (fileInputRef.current) fileInputRef.current.value = "";
            }}
          />
        </main>

        <RightPanelDrawer activePanel={activePanel} onClose={() => setActivePanel(null)}>
          {activePanel === "cart" ? (
            <>
              <CartPanel
                cart={cart}
                onRefresh={() => loadCart().catch((e) => toast.error(String(e)))}
                onUpdate={updateCartQuantity}
                onRemove={removeCartItem}
                onClear={clearCart}
                onPrepareCheckout={prepareCheckoutAction}
              />
              <CheckoutPanel
                checkoutSession={checkoutSession}
                flags={checkoutFlags}
                setFlags={setCheckoutFlags}
                onConfirm={confirmCheckoutAction}
              />
            </>
          ) : null}
          {activePanel === "reports" ? (
            <>
              <SkinReportCard
                skinSummary={skinSummary}
                report={report}
                uploadMetadata={latestUploadMetadata}
                viewMode={viewMode}
                onGenerateReport={generateReport}
                onQuickLook={openReportQuickLook}
                onOpenFullReport={openFullReport}
              />
              <ReportHistoryPanel
                reports={reports}
                viewMode={viewMode}
                onRefresh={() => loadReports().catch((e) => toast.error(String(e)))}
                trends={reportTrends}
                comparison={reportComparison}
                onQuickLook={openReportQuickLook}
                onOpenFullReport={openFullReport}
                onCompareReports={compareTopReports}
              />
            </>
          ) : null}
          {activePanel === "orders" ? (
            <>
              <OrdersPanel
                orders={orders}
                latestOrderNumber={typeof order?.orderNumber === "string" ? order.orderNumber : undefined}
                onRefresh={() => loadOrders().catch((e) => toast.error(String(e)))}
                onTrackLatest={() => loadLatestOrder().catch((e) => toast.error(String(e)))}
              />
              <OrderTrackingCard
                order={order}
                onLoadLatest={() => loadLatestOrder().catch((e) => toast.error(String(e)))}
              />
            </>
          ) : null}
          {activePanel === "grounding" ? (
            <>
              <LiveDiagnosticPanel
                viewMode={viewMode}
                onToggleViewMode={handleToggleViewMode}
                skinSummary={skinSummary}
                uploadMetadata={latestUploadMetadata}
                safetyTriage={safetyTriage}
                imageFile={currentAnalysisImageFile}
                onGenerateReport={generateReport}
              />
              {viewMode === "expert" ? (
                <GroundingPanel
                  grounding={recommendationGrounding}
                  productEvidence={productEvidence}
                  trace={latestTrace ?? actionTrace}
                  onLoadLatestTrace={() => loadLatestTrace().catch((e) => toast.error(String(e)))}
                />
              ) : null}
            </>
          ) : null}
          {activePanel === "preferences" ? (
            <PreferencePanel
              preferences={preferences}
              onSave={savePreferenceProfile}
              onDelete={() => setConfirmDeletePreferencesOpen(true)}
            />
          ) : null}
          {activePanel === "notifications" ? (
            <NotificationCenter
              onClose={() => setActivePanel(null)}
              onRefreshCount={setUnreadNotificationsCount}
            />
          ) : null}
        </RightPanelDrawer>
      </div>
      <ReportQuickLookModal
        viewMode={viewMode}
        onToggleViewMode={handleToggleViewMode}
        report={quickLookReport}
        open={quickLookOpen}
        onClose={() => setQuickLookOpen(false)}
        onOpenFullReport={openFullReport}
        xaiImageFile={
          quickLookReport?.reportId && quickLookReport.reportId === report?.reportId
            ? currentAnalysisImageFile
            : null
        }
      />
      <ConfirmationModal
        open={confirmRoutineOpen}
        title="Add supportive routine to cart?"
        description="This will add the currently recommended database products to your cart. It will not start checkout, and you can remove items before confirming a sandbox order."
        confirmLabel="Add routine"
        onConfirm={addRoutineToCart}
        onCancel={() => setConfirmRoutineOpen(false)}
      />
      <ConfirmationModal
        open={confirmDeletePreferencesOpen}
        title="Delete personalization preferences?"
        description="This removes your optional skincare preference profile from the database. It does not delete reports, orders, cart items, or analysis records."
        confirmLabel="Delete preferences"
        onConfirm={deletePreferenceProfile}
        onCancel={() => setConfirmDeletePreferencesOpen(false)}
      />
      <CommandBar
        isOpen={commandBarOpen}
        onClose={() => setCommandBarOpen(false)}
      />
      <ProductCompareDrawer
        comparedProductIds={comparedProductIds}
        onClear={() => setComparedProductIds([])}
        onRemove={(id) => setComparedProductIds((prev) => prev.filter((x) => x !== id))}
        userContext={{
          skinType: String(skinSummary?.skinType || ""),
          condition: String(skinSummary?.estimatedCondition || ""),
          safetyTriage: String(safetyTriage?.level || ""),
        }}
      />
      {isCameraOpen && (
        <LiveCameraCapture
          onCapture={handleCameraCapture}
          onClose={() => setIsCameraOpen(false)}
        />
      )}
      <OnboardingTour />
      <OnboardingChecklist
        hasSkinAnalysis={!!skinAnalysis}
        reportsCount={reports.length}
      />
    </AppShell>
    </ProtectedRoute>
  );
}

function summarizeSkin(a: unknown): Record<string, unknown> {
  const x = isRecord(a) ? a : {};
  const confidence = isRecord(x.confidence) ? x.confidence : undefined;
  return {
    type: x?.type,
    condition: x?.condition,
    severity: x?.severity,
    recommendationPolicy: x?.recommendation_policy,
    yoloCount: x?.yolo_count,
    confidence,
    probs: x?.probs,
    apiSourceStatus: x?.apiSourceStatus,
    visualFailureReasons: x?.visualFailureReasons,
    rawResponseShape: x?.rawResponseShape,
    routing: x?.routing,
  };
}

function isRecord(value: unknown): value is JsonRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function getCartItemCount(cart: JsonRecord | null) {
  const items = cart?.items;
  if (!Array.isArray(items)) return 0;
  return items.reduce((sum, item) => {
    if (!isRecord(item)) return sum;
    return sum + (typeof item.quantity === "number" ? item.quantity : 0);
  }, 0);
}

function getUploadedImageMetadata(value: unknown): UploadedImageMetadata | null {
  if (!isRecord(value)) return null;
  const direct = isRecord(value.uploadMetadata) ? value.uploadMetadata : undefined;
  const nested = isRecord(value.uploadedImage) ? value.uploadedImage : undefined;
  const metadata = direct ?? nested;
  if (!metadata) return null;
  return {
    fileName: typeof metadata.fileName === "string" ? metadata.fileName : undefined,
    mimeType: typeof metadata.mimeType === "string" ? metadata.mimeType : undefined,
    fileSize: typeof metadata.fileSize === "number" ? metadata.fileSize : undefined,
    uploadTimestamp:
      typeof metadata.uploadTimestamp === "string"
        ? metadata.uploadTimestamp
        : undefined,
    frontendStorageStatus:
      metadata.frontendStorageStatus === "not_stored" ||
      metadata.frontendStorageStatus === "object_url_preview_only_revoked" ||
      metadata.frontendStorageStatus === "unknown"
        ? metadata.frontendStorageStatus
        : undefined,
  };
}

async function fileToHtmlImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Failed to load image"));
    });
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function assessImageQuality(
  file: File,
  img: HTMLImageElement,
  detections: faceapi.FaceDetection[]
): FaceGatekeeperV2Result {
  const width = img.width;
  const height = img.height;
  const imageArea = width * height;
  const faceCount = detections.length;
  const faceDetected = faceCount > 0;
  const singleFace = faceCount === 1;

  // 1. Resolution Check
  let resolutionStatus: "PASS" | "WARNING" | "FAIL" = "PASS";
  let resolutionScore = 100;
  const minDim = Math.min(width, height);
  if (width < 256 || height < 256) {
    resolutionStatus = "FAIL";
    resolutionScore = Math.round((minDim / 256) * 30);
  } else if (width < 512 || height < 512) {
    resolutionStatus = "WARNING";
    resolutionScore = 30 + Math.round(((minDim - 256) / 256) * 40);
  } else {
    resolutionScore = Math.min(100, 70 + Math.round(((minDim - 512) / 1024) * 30));
  }

  // Draw image to a small offscreen canvas to compute brightness, contrast, and blur
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  let brightnessScore = 100;
  let contrastScore = 100;
  let blurScore = 100;

  let avgLuminance = 128;
  let stdDev = 50;
  let lapVar = 30;
  let distFromIdeal = 0;

  if (ctx) {
    ctx.drawImage(img, 0, 0, 128, 128);
    const imgData = ctx.getImageData(0, 0, 128, 128);
    const data = imgData.data;

    let lumSum = 0;
    const Y: number[] = new Array(128 * 128);
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const yVal = 0.299 * r + 0.587 * g + 0.114 * b;
      lumSum += yVal;
      Y[i / 4] = yVal;
    }
    avgLuminance = lumSum / (128 * 128);

    // Brightness score (0 to 100) based on distance from ideal 128
    distFromIdeal = Math.abs(avgLuminance - 128);
    brightnessScore = Math.max(0, 100 - Math.round((distFromIdeal / 128) * 100));

    // Contrast Check (std dev of luminance)
    let varSum = 0;
    for (let i = 0; i < Y.length; i++) {
      const diff = Y[i] - avgLuminance;
      varSum += diff * diff;
    }
    const variance = varSum / Y.length;
    stdDev = Math.sqrt(variance);
    contrastScore = Math.min(100, Math.round((stdDev / 50) * 100));

    // Sharpness Check (Laplacian variance approximation)
    let lapSum = 0;
    let lapSqSum = 0;
    let count = 0;
    const w = 128;
    const h = 128;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const val = Y[idx] * 4 - Y[idx - 1] - Y[idx + 1] - Y[idx - w] - Y[idx + w];
        lapSum += val;
        lapSqSum += val * val;
        count++;
      }
    }
    const lapMean = lapSum / count;
    lapVar = (lapSqSum / count) - (lapMean * lapMean);
    blurScore = Math.min(100, Math.max(0, Math.round((lapVar / 25) * 100)));
  }

  // Face size and centeredness
  let faceSizeRatio = 0;
  let faceSizeScore = 0;
  let centerednessScore = 0;
  let bestBox: any = undefined;

  if (faceDetected) {
    const best = detections.reduce((a, b) => {
      const areaA = a.box.width * a.box.height;
      const areaB = b.box.width * b.box.height;
      return areaB > areaA ? b : a;
    });
    bestBox = {
      x: Math.round(best.box.x),
      y: Math.round(best.box.y),
      width: Math.round(best.box.width),
      height: Math.round(best.box.height),
    };
    faceSizeRatio = (best.box.width * best.box.height) / imageArea;
    faceSizeScore = Math.min(100, Math.round((faceSizeRatio / 0.3) * 100));

    // Centeredness: distance of face center from image center
    const imgCenterX = width / 2;
    const imgCenterY = height / 2;
    const faceCenterX = best.box.x + best.box.width / 2;
    const faceCenterY = best.box.y + best.box.height / 2;
    const dx = faceCenterX - imgCenterX;
    const dy = faceCenterY - imgCenterY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const maxDistance = Math.sqrt((width * width + height * height) / 4);
    const normalizedDistance = distance / maxDistance;
    centerednessScore = Math.max(0, 100 - Math.round(normalizedDistance * 100));
  }

  // Quality logic decisions
  const warnings: string[] = [];
  const failReasons: string[] = [];
  const retakeAdvice: string[] = [];

  if (!faceDetected) {
    failReasons.push("No usable face detected.");
    retakeAdvice.push("Please upload a clear front-facing facial image.");
  } else if (faceCount > 1) {
    failReasons.push("Multiple faces detected.");
    retakeAdvice.push("Please upload an image with only one face.");
  }

  if (resolutionStatus === "FAIL") {
    failReasons.push("Image resolution is too low.");
    retakeAdvice.push("Please capture with a higher resolution camera.");
  } else if (resolutionStatus === "WARNING") {
    warnings.push("Image resolution is slightly low.");
    retakeAdvice.push("A higher resolution image is recommended.");
  }

  if (avgLuminance < 45) {
    failReasons.push("Image is too dark.");
    retakeAdvice.push("Please retake in brighter natural light.");
  } else if (avgLuminance > 220) {
    warnings.push("Image appears too bright.");
    retakeAdvice.push("Please avoid harsh direct light.");
  } else if (distFromIdeal > 60) {
    warnings.push("Suboptimal lighting detected.");
    retakeAdvice.push("Try to retake in even, natural light.");
  }

  if (stdDev < 25) {
    warnings.push("Image contrast is low.");
    retakeAdvice.push("Ensure light source is in front of you, not behind.");
  }

  if (lapVar < 5) {
    failReasons.push("Image is extremely blurry.");
    retakeAdvice.push("Please hold the camera steady and focus.");
  } else if (lapVar < 15) {
    warnings.push("Image appears slightly blurry.");
    retakeAdvice.push("Try to keep the camera steady to avoid motion blur.");
  }

  if (faceDetected) {
    if (faceSizeRatio < 0.05) {
      failReasons.push("Face is too far from the camera.");
      retakeAdvice.push("Please move closer so your face fills more of the frame.");
    } else if (faceSizeRatio < 0.12) {
      warnings.push("Face is relatively small in the frame.");
      retakeAdvice.push("Move slightly closer to the camera.");
    }

    if (centerednessScore < 60) {
      warnings.push("Face is off-center.");
      retakeAdvice.push("Center your face in the camera frame.");
    }
  }

  let status: FaceGatekeeperQualityStatus = "PASS";
  if (failReasons.length > 0) {
    status = "FAIL";
  } else if (warnings.length > 0) {
    status = "WARNING";
  }

  // Overall quality score
  let totalScore = 100;
  if (faceDetected) {
    totalScore = Math.round(
      (resolutionScore + brightnessScore + contrastScore + blurScore + faceSizeScore + centerednessScore) / 6
    );
  } else {
    totalScore = 0;
  }

  const accepted = status !== "FAIL";

  return {
    accepted,
    reason: failReasons.length ? failReasons[0] : undefined,
    face: {
      faceDetected,
      faceCount,
      singleFace,
      boundingBox: bestBox,
      faceSizeRatio,
      centerednessScore,
    },
    quality: {
      status,
      score: totalScore,
      blurScore,
      brightnessScore,
      contrastScore,
      resolutionScore,
      faceSizeScore,
      centerednessScore,
      warnings,
      failReasons,
      retakeAdvice,
    },
    privacy: {
      rawImageStored: false,
      base64Stored: false,
      objectUrlStored: false,
      faceCropStored: false,
      localPathStored: false,
    },
  };
}
