import React from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { useCandidateLogout } from "@workspace/api-client-react";
import { useCandidateAuth } from "@/lib/candidate-context";
import { LayoutList, Briefcase, User, FileText, LogOut } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

export function CandidateLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { account, refresh } = useCandidateAuth();
  const queryClient = useQueryClient();
  const logout = useCandidateLogout();

  const navItems = [
    { href: "/portal", label: "My Applications", icon: LayoutList },
    { href: "/portal/jobs", label: "Browse Jobs", icon: Briefcase },
    { href: "/portal/resume", label: "Resume", icon: FileText },
    { href: "/portal/profile", label: "Profile", icon: User },
  ];

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSettled: async () => {
        queryClient.clear();
        await refresh();
      },
    });
  };

  const initials =
    (account?.firstName?.[0] || "") + (account?.lastName?.[0] || "") ||
    account?.email?.[0]?.toUpperCase() ||
    "C";

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className="w-64 border-r border-sidebar-border bg-sidebar text-sidebar-foreground flex flex-col h-full">
        <div className="p-4 h-16 flex items-center">
          <Link href="/portal" className="flex items-center gap-2.5 font-bold text-lg tracking-tight group">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold shadow-sm shadow-primary/30 transition-transform group-hover:scale-105">
              TF
            </div>
            <span>TalentFlow</span>
          </Link>
        </div>

        <div className="px-4 pb-3">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Candidate Portal
          </span>
        </div>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto custom-scrollbar">
          {navItems.map((item) => {
            const isActive =
              location === item.href ||
              (item.href !== "/portal" && location.startsWith(item.href));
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
                    layoutId="candidate-nav-active"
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
            <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">
              {account?.firstName} {account?.lastName}
            </div>
            <div className="text-xs text-muted-foreground truncate">{account?.email}</div>
          </div>
          <ThemeToggle />
          <button
            onClick={handleLogout}
            className="p-2 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            title="Log out"
            aria-label="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto bg-background custom-scrollbar">{children}</main>
    </div>
  );
}
