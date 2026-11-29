import { PortalGuard } from "@/components/portal/shell";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <PortalGuard>{children}</PortalGuard>;
}
