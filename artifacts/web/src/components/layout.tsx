import React from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { useAuth } from "@workspace/replit-auth-web";
import { useAppContext } from "@/lib/context";
import { useListCompanies, getListCompaniesQueryKey } from "@workspace/api-client-react";
import { LayoutDashboard, Briefcase, Users, UsersRound, Settings, LogOut, ChevronsUpDown, Check, Plus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { companyId, setCompanyId } = useAppContext();
  const { data: companies } = useListCompanies({
    query: { enabled: !!user, queryKey: getListCompaniesQueryKey() }
  });

  const activeCompany = companies?.find(c => c.id === companyId);

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/jobs", label: "Jobs", icon: Briefcase },
    { href: "/candidates", label: "Candidates", icon: Users },
    { href: "/team", label: "Team", icon: UsersRound },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className="w-64 border-r border-sidebar-border bg-sidebar text-sidebar-foreground flex flex-col h-full">
        <div className="p-4 h-16 flex items-center">
          <Link href="/" className="flex items-center gap-2.5 font-bold text-lg tracking-tight group">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold shadow-sm shadow-primary/30 transition-transform group-hover:scale-105">
              TF
            </div>
            <span>TalentFlow</span>
          </Link>
        </div>

        <div className="px-3 pb-3">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center justify-between w-full px-3 py-2.5 bg-card border border-border rounded-lg hover:bg-muted transition-colors text-sm font-medium shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-6 h-6 rounded-md bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold flex-shrink-0">
                  {activeCompany?.name?.[0]?.toUpperCase() || "?"}
                </div>
                <span className="truncate">{activeCompany?.name || "Select Company"}</span>
                {activeCompany?.isDemo && (
                  <Badge variant="secondary" className="ml-0.5 px-1.5 py-0 text-[10px] flex-shrink-0">
                    Demo
                  </Badge>
                )}
              </div>
              <ChevronsUpDown className="w-4 h-4 opacity-50 flex-shrink-0" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="start">
              <DropdownMenuLabel className="text-xs text-muted-foreground">Workspaces</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {companies?.map(c => (
                <DropdownMenuItem key={c.id} onClick={() => setCompanyId(c.id)} className="cursor-pointer gap-2">
                  <div className="w-5 h-5 rounded bg-primary/10 text-primary flex items-center justify-center text-[10px] font-semibold flex-shrink-0">
                    {c.name?.[0]?.toUpperCase() || "?"}
                  </div>
                  <span className="truncate flex-1">{c.name}</span>
                  {c.isDemo && (
                    <Badge variant="secondary" className="px-1.5 py-0 text-[10px] flex-shrink-0">
                      Demo
                    </Badge>
                  )}
                  {c.id === companyId && <Check className="w-4 h-4 text-primary flex-shrink-0" />}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild className="cursor-pointer gap-2">
                <Link href="/create-company">
                  <div className="w-5 h-5 rounded bg-muted text-muted-foreground flex items-center justify-center flex-shrink-0">
                    <Plus className="w-3.5 h-3.5" />
                  </div>
                  <span className="truncate flex-1">Create workspace</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto custom-scrollbar">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="nav-active"
                    className="absolute inset-0 rounded-lg bg-primary/10"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                <item.icon className="w-4 h-4 relative z-10" />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-sidebar-border flex items-center gap-2">
          <Avatar className="w-9 h-9 border border-border">
            <AvatarImage src={user?.profileImageUrl || undefined} />
            <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">{user?.firstName?.[0] || user?.email?.[0] || "U"}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">{user?.firstName} {user?.lastName}</div>
            <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
          </div>
          <ThemeToggle />
          <button
            onClick={logout}
            className="p-2 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            title="Log out"
            aria-label="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto bg-background custom-scrollbar">
        {activeCompany?.isDemo && (
          <div className="flex items-start gap-2.5 px-6 py-3 bg-secondary/60 border-b border-border text-sm text-secondary-foreground">
            <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-muted-foreground" />
            <p>
              You're in the shared <span className="font-medium">Demo</span> workspace. It's visible to everyone signed in, and any changes you make here can be seen and edited by others. Create your own workspace for private work.
            </p>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
