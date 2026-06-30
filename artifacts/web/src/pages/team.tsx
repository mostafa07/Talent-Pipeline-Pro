import React, { useState, useMemo } from "react";
import { useListMembers, useAddMember, getListMembersQueryKey } from "@workspace/api-client-react";
import { useAppContext } from "@/lib/context";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Mail, Shield, UserPlus, Search, AlertCircle } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { PageTransition } from "@/lib/motion";

export default function Team() {
  const { companyId } = useAppContext();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isAdding, setIsAdding] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState("recruiter");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const { data: members, isLoading, isError, refetch } = useListMembers(
    companyId ?? 0,
    { query: { enabled: !!companyId, queryKey: getListMembersQueryKey(companyId ?? 0) } }
  );

  const addMember = useAddMember();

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
    addMember.mutate({
      companyId,
      data: { email: newEmail, role: newRole }
    }, {
      onSuccess: () => {
        setNewEmail("");
        setNewRole("recruiter");
        setIsAdding(false);
        queryClient.invalidateQueries({ queryKey: getListMembersQueryKey(companyId) });
        toast({ title: "Team member added successfully." });
      },
      onError: () => {
        toast({ title: "Failed to add team member.", variant: "destructive" });
      }
    });
  };

  return (
    <PageTransition className="p-8 max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Team Members</h1>
          <p className="text-muted-foreground mt-1">Manage who has access to your workspace.</p>
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="bg-primary text-primary-foreground px-4 py-2 rounded-md font-medium text-sm flex items-center gap-2 shadow-sm shadow-primary/20 hover:opacity-90 active:scale-95 transition-all"
        >
          <UserPlus className="w-4 h-4" /> Add Member
        </button>
      </div>

      {isAdding && (
        <Card className="border-primary/50 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Invite New Member</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddMember} className="flex items-end gap-4">
              <div className="flex-1 space-y-1">
                <label className="text-sm font-medium text-muted-foreground">Email Address</label>
                <input 
                  type="email" 
                  value={newEmail}
                  onChange={e => setNewEmail(e.target.value)}
                  placeholder="colleague@company.com"
                  className="w-full p-2 border rounded-md"
                  required
                />
              </div>
              <div className="w-48 space-y-1">
                <label className="text-sm font-medium text-muted-foreground">Role</label>
                <select 
                  value={newRole}
                  onChange={e => setNewRole(e.target.value)}
                  className="w-full p-2 border rounded-md bg-background"
                >
                  <option value="admin">Admin</option>
                  <option value="recruiter">Recruiter</option>
                  <option value="interviewer">Interviewer</option>
                </select>
              </div>
              <button 
                type="submit" 
                disabled={addMember.isPending}
                className="bg-primary text-primary-foreground px-6 py-2 rounded-md font-medium disabled:opacity-50 h-[42px]"
              >
                {addMember.isPending ? "Inviting..." : "Send Invite"}
              </button>
            </form>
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
        <div className="space-y-4">
          {[1,2,3].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg"></div>)}
        </div>
      ) : filtered.length ? (
        <div className="grid gap-4">
          {filtered.map(member => (
            <Card key={member.id}>
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={member.profileImageUrl || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {member.firstName?.[0] || member.email?.[0] || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="font-semibold">{member.firstName ? `${member.firstName} ${member.lastName}` : 'Pending Invite'}</div>
                    <div className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5">
                      <Mail className="w-3.5 h-3.5" /> {member.email}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize flex items-center gap-1.5 border
                    ${member.role === 'admin' ? 'bg-purple-50 text-purple-700 border-purple-200' : 
                      member.role === 'recruiter' ? 'bg-blue-50 text-blue-700 border-blue-200' : 
                      'bg-gray-50 text-gray-700 border-gray-200'}
                  `}>
                    <Shield className="w-3 h-3" />
                    {member.role}
                  </span>
                  <button className="text-sm text-muted-foreground hover:text-foreground font-medium px-2 py-1 rounded hover:bg-muted transition-colors">
                    Edit
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 text-muted-foreground">
          {members?.length ? "No members match your search." : "No team members found."}
        </div>
      )}
    </PageTransition>
  );
}
