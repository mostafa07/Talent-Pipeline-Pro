import React, { useState, useMemo } from "react";
import {
  useListMembers,
  useListInvitations,
  useAddMember,
  useUpdateMember,
  useRemoveMember,
  useCancelInvitation,
  useListCompanies,
  getListMembersQueryKey,
  getListInvitationsQueryKey,
  getListCompaniesQueryKey,
} from "@workspace/api-client-react";
import { useAppContext } from "@/lib/context";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Mail,
  Shield,
  UserPlus,
  Search,
  Trash2,
  Clock,
  AlertCircle,
} from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty";
import { PageTransition, StaggerContainer, MotionItem } from "@/lib/motion";

const ROLES = ["admin", "recruiter", "interviewer"] as const;

function roleBadgeClass(role: string) {
  if (role === "admin") return "bg-purple-50 text-purple-700 border-purple-200";
  if (role === "recruiter") return "bg-blue-50 text-blue-700 border-blue-200";
  return "bg-gray-50 text-gray-700 border-gray-200";
}

export default function Team() {
  const { companyId } = useAppContext();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isAdding, setIsAdding] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState("recruiter");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [pendingRemoval, setPendingRemoval] = useState<
    { type: "member" | "invitation"; id: number; label: string } | null
  >(null);

  const { data: companies } = useListCompanies({
    query: { queryKey: getListCompaniesQueryKey() },
  });
  const currentRole = useMemo(
    () => companies?.find((c) => c.id === companyId)?.role ?? null,
    [companies, companyId],
  );
  const isAdmin = currentRole === "admin";

  const {
    data: members,
    isLoading,
    isError,
    refetch,
  } = useListMembers(companyId ?? 0, {
    query: {
      enabled: !!companyId,
      queryKey: getListMembersQueryKey(companyId ?? 0),
    },
  });

  const { data: invitations } = useListInvitations(companyId ?? 0, {
    query: {
      enabled: !!companyId,
      queryKey: getListInvitationsQueryKey(companyId ?? 0),
    },
  });

  const addMember = useAddMember();
  const updateMember = useUpdateMember();
  const removeMember = useRemoveMember();
  const cancelInvitation = useCancelInvitation();

  const invalidateAll = () => {
    if (!companyId) return;
    queryClient.invalidateQueries({
      queryKey: getListMembersQueryKey(companyId),
    });
    queryClient.invalidateQueries({
      queryKey: getListInvitationsQueryKey(companyId),
    });
  };

  const filtered = useMemo(() => {
    if (!members) return [];
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (roleFilter !== "all" && m.role !== roleFilter) return false;
      if (q) {
        const haystack = [m.firstName, m.lastName, m.email]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [members, search, roleFilter]);

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;
    addMember.mutate(
      { companyId, data: { email: newEmail, role: newRole } },
      {
        onSuccess: (result) => {
          setNewEmail("");
          setNewRole("recruiter");
          setIsAdding(false);
          invalidateAll();
          toast({
            title:
              result.status === "invited"
                ? "Invitation sent. They'll join when they first sign in."
                : "Team member added successfully.",
          });
        },
        onError: () => {
          toast({
            title: "Failed to add team member.",
            description: "Please check the email and role and try again.",
            variant: "destructive",
          });
        },
      },
    );
  };

  const handleRoleChange = (memberId: number, role: string) => {
    if (!companyId) return;
    updateMember.mutate(
      { companyId, memberId, data: { role } },
      {
        onSuccess: () => {
          invalidateAll();
          toast({ title: "Role updated." });
        },
        onError: () => {
          toast({ title: "Failed to update role.", variant: "destructive" });
        },
      },
    );
  };

  const confirmRemoval = () => {
    if (!companyId || !pendingRemoval) return;
    const { type, id } = pendingRemoval;
    if (type === "member") {
      removeMember.mutate(
        { companyId, memberId: id },
        {
          onSuccess: () => {
            invalidateAll();
            toast({ title: "Member removed." });
          },
          onError: () => {
            toast({
              title: "Failed to remove member.",
              variant: "destructive",
            });
          },
        },
      );
    } else {
      cancelInvitation.mutate(
        { companyId, invitationId: id },
        {
          onSuccess: () => {
            invalidateAll();
            toast({ title: "Invitation cancelled." });
          },
          onError: () => {
            toast({
              title: "Failed to cancel invitation.",
              variant: "destructive",
            });
          },
        },
      );
    }
    setPendingRemoval(null);
  };

  return (
    <PageTransition className="p-8 max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Team Members</h1>
          <p className="text-muted-foreground mt-1">
            Manage who has access to your workspace.
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setIsAdding(!isAdding)}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-md font-medium text-sm flex items-center gap-2 shadow-sm shadow-primary/20 hover:opacity-90 active:scale-95 transition-all"
          >
            <UserPlus className="w-4 h-4" /> Add Member
          </button>
        )}
      </div>

      {isAdmin && isAdding && (
        <Card className="border-primary/50 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Invite New Member</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddMember} className="flex items-end gap-4">
              <div className="flex-1 space-y-1">
                <label className="text-sm font-medium text-muted-foreground">
                  Email Address
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="colleague@company.com"
                  className="w-full p-2 border rounded-md"
                  required
                />
              </div>
              <div className="w-48 space-y-1">
                <label className="text-sm font-medium text-muted-foreground">
                  Role
                </label>
                <Select value={newRole} onValueChange={setNewRole}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
                      <SelectItem key={r} value={r} className="capitalize">
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <button
                type="submit"
                disabled={addMember.isPending}
                className="bg-primary text-primary-foreground px-6 py-2 rounded-md font-medium disabled:opacity-50 h-[42px]"
              >
                {addMember.isPending ? "Inviting..." : "Send Invite"}
              </button>
            </form>
            <p className="text-xs text-muted-foreground mt-3">
              You can invite someone who hasn't signed in yet. They'll
              automatically join when they first log in.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="pl-9"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="p-2 border rounded-md bg-background text-sm w-full sm:w-44"
        >
          <option value="all">All roles</option>
          <option value="admin">Admin</option>
          <option value="recruiter">Recruiter</option>
          <option value="interviewer">Interviewer</option>
        </select>
      </div>

      {isError ? (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load team members</AlertTitle>
          <AlertDescription className="flex items-center gap-3">
            <span>Something went wrong while fetching your team.</span>
            <button
              onClick={() => refetch()}
              className="underline font-medium hover:opacity-80"
            >
              Try again
            </button>
          </AlertDescription>
        </Alert>
      ) : isLoading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-lg" />
          ))}
        </div>
      ) : filtered.length ? (
        <StaggerContainer className="grid gap-4">
          {filtered.map((member) => (
            <MotionItem key={member.id}>
            <Card>
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={member.profileImageUrl || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {member.firstName?.[0] || member.email?.[0] || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      {member.firstName
                        ? `${member.firstName} ${member.lastName ?? ""}`.trim()
                        : member.email}
                    </div>
                    <div className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5 truncate">
                      <Mail className="w-3.5 h-3.5 shrink-0" /> {member.email}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {isAdmin ? (
                    <Select
                      value={member.role}
                      onValueChange={(v) => handleRoleChange(member.id, v)}
                      disabled={updateMember.isPending}
                    >
                      <SelectTrigger className="w-36 capitalize">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLES.map((r) => (
                          <SelectItem key={r} value={r} className="capitalize">
                            {r}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <span
                      className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize flex items-center gap-1.5 border ${roleBadgeClass(
                        member.role,
                      )}`}
                    >
                      <Shield className="w-3 h-3" />
                      {member.role}
                    </span>
                  )}
                  {isAdmin && (
                    <button
                      onClick={() =>
                        setPendingRemoval({
                          type: "member",
                          id: member.id,
                          label: member.firstName
                            ? `${member.firstName} ${member.lastName ?? ""}`.trim()
                            : member.email || "this member",
                        })
                      }
                      className="text-muted-foreground hover:text-destructive p-2 rounded hover:bg-muted transition-colors"
                      aria-label="Remove member"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
            </MotionItem>
          ))}
        </StaggerContainer>
      ) : (
        <Empty className="py-12 bg-muted/30 border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UserPlus className="w-6 h-6" />
            </EmptyMedia>
            <EmptyTitle>
              {members?.length ? "No members match your search" : "No team members found"}
            </EmptyTitle>
            <EmptyDescription>
              {members?.length
                ? "Try adjusting your search or role filter."
                : "Invite teammates to collaborate in this workspace."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      {invitations && invitations.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-lg font-semibold">Pending Invitations</h2>
          </div>
          <div className="grid gap-4">
            {invitations.map((invite) => (
              <Card key={invite.id} className="border-dashed">
                <CardContent className="p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <Avatar className="w-10 h-10">
                      <AvatarFallback className="bg-muted text-muted-foreground">
                        {invite.email[0]?.toUpperCase() || "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="font-semibold truncate">
                        {invite.email}
                      </div>
                      <div className="text-sm text-muted-foreground mt-0.5">
                        Invited — awaiting first sign-in
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize flex items-center gap-1.5 border ${roleBadgeClass(
                        invite.role,
                      )}`}
                    >
                      <Shield className="w-3 h-3" />
                      {invite.role}
                    </span>
                    {isAdmin && (
                      <button
                        onClick={() =>
                          setPendingRemoval({
                            type: "invitation",
                            id: invite.id,
                            label: invite.email,
                          })
                        }
                        className="text-muted-foreground hover:text-destructive p-2 rounded hover:bg-muted transition-colors"
                        aria-label="Cancel invitation"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      <AlertDialog
        open={!!pendingRemoval}
        onOpenChange={(open) => !open && setPendingRemoval(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingRemoval?.type === "invitation"
                ? "Cancel invitation?"
                : "Remove team member?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingRemoval?.type === "invitation"
                ? `This will revoke the pending invitation for ${pendingRemoval?.label}.`
                : `This will remove ${pendingRemoval?.label} from the workspace. They will lose access immediately.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmRemoval}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {pendingRemoval?.type === "invitation" ? "Cancel Invite" : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageTransition>
  );
}
