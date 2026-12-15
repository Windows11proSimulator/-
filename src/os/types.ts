import type { ReactNode } from "react";

export interface Rect { x: number; y: number; w: number; h: number }
export interface MenuItem {
  label?: string; icon?: ReactNode; onClick?: () => void; disabled?: boolean; sep?: boolean;
  sub?: MenuItem[]; checked?: boolean; shortcut?: string; danger?: boolean;
}
export interface MsgButton { label: string; primary?: boolean; onClick?: () => void }
export interface MsgBox { title: string; message: ReactNode; icon?: "info" | "error" | "warn" | "question"; buttons?: MsgButton[] }
export interface Notif { id: string; appId: string; title: string; body: string; at: number; icon?: string }
export type Panel = null | "start" | "search" | "quick" | "notif" | "widgets" | "taskview" | "tray";
export type Phase = "boot" | "lock" | "signin" | "desktop" | "off" | "sleep" | "restarting";
export interface AppProps { winId: string; props?: any }
