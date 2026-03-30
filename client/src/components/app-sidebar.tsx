import { Link, useLocation } from "wouter";
import { Home, Users } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarHeader,
} from "@/components/ui/sidebar";

const navItems = [
  { label: "Übersicht", href: "/", icon: Home },
  { label: "Kontakte", href: "/contacts", icon: Users },
];

function LogoMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="MeinCRM Logo"
    >
      <rect x="2" y="6" width="24" height="16" rx="3" stroke="currentColor" strokeWidth="2" />
      <circle cx="10" cy="13" r="3" stroke="currentColor" strokeWidth="1.5" />
      <path d="M16 11h6M16 15h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <Link href="/" className="flex items-center gap-2.5" data-testid="logo-link">
          <LogoMark />
          <span className="font-display text-lg font-bold tracking-tight">MeinCRM</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={
                      item.href === "/"
                        ? location === "/"
                        : location.startsWith(item.href)
                    }
                  >
                    <Link href={item.href} data-testid={`nav-${item.label.toLowerCase()}`}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
