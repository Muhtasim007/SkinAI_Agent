"use client";

/**
 * TopGlassNav — legacy shim kept for backward compatibility.
 * All rendering is now delegated to AppNavbar which implements the
 * new grouped, animated, responsive navigation system.
 */
import { AppNavbar, type ChatPanelKey } from "@/components/navigation/AppNavbar";

export type { ChatPanelKey };

export function TopGlassNav({
  activePanel,
  cartItemCount,
  hasSkinAnalysis,
  theme,
  onToggleSidebar,
  onNewChat,
  onTogglePanel,
  onToggleTheme,
  onGenerateReport,
  unreadNotificationsCount,
  user,
  demoMode,
  onLogout,
  onOpenCommandBar,
}: {
  activePanel: ChatPanelKey | null;
  cartItemCount: number;
  hasSkinAnalysis: boolean;
  theme: "light" | "dark";
  onToggleSidebar: () => void;
  onNewChat: () => void;
  onTogglePanel: (panel: ChatPanelKey) => void;
  onToggleTheme: () => void;
  onGenerateReport: () => void;
  unreadNotificationsCount?: number;
  user?: { name?: string; email?: string; role?: string } | null;
  demoMode?: boolean;
  onLogout: () => void;
  onOpenCommandBar?: () => void;
}) {
  return (
    <AppNavbar
      activePanel={activePanel}
      cartItemCount={cartItemCount}
      hasSkinAnalysis={hasSkinAnalysis}
      theme={theme}
      onToggleSidebar={onToggleSidebar}
      onNewChat={onNewChat}
      onTogglePanel={onTogglePanel}
      onToggleTheme={onToggleTheme}
      onGenerateReport={onGenerateReport}
      unreadNotificationsCount={unreadNotificationsCount}
      user={user}
      demoMode={demoMode}
      onLogout={onLogout}
      onOpenCommandBar={onOpenCommandBar}
    />
  );
}
