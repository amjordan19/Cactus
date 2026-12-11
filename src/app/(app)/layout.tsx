import { AppShell } from "@/components/layout/app-shell";

/** Every signed-in screen sits inside the app frame (sidebar, top bar, tabs). */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
