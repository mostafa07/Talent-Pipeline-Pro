import React from "react";
import { useListCandidates, getListCandidatesQueryKey } from "@workspace/api-client-react";
import { useAppContext } from "@/lib/context";
import { Link } from "wouter";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { MapPin, Briefcase, Mail } from "lucide-react";
import { format } from "date-fns";

export default function Candidates() {
  const { companyId } = useAppContext();
  
  const { data: candidates, isLoading } = useListCandidates(
    { companyId: companyId! },
    { query: { enabled: !!companyId, queryKey: getListCandidatesQueryKey({ companyId: companyId! }) } }
  );

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Candidates</h1>
        <button className="bg-primary text-primary-foreground px-4 py-2 rounded-md font-medium text-sm">
          Add Candidate
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3,4,5,6].map(i => <div key={i} className="h-48 bg-muted animate-pulse rounded-lg"></div>)}
        </div>
      ) : candidates?.length ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {candidates.map(candidate => (
            <Link key={candidate.id} href={`/candidates/${candidate.id}`}>
              <Card className="p-6 transition-all hover:border-primary/50 hover:shadow-md cursor-pointer h-full">
                <div className="flex items-start gap-4 mb-4">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={candidate.avatarUrl || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {candidate.firstName[0]}{candidate.lastName[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-semibold text-lg">{candidate.firstName} {candidate.lastName}</h3>
                    <div className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                      <Briefcase className="w-3.5 h-3.5" />
                      <span className="truncate max-w-[180px]">{candidate.currentTitle || "No title"} {candidate.currentCompany ? `at ${candidate.currentCompany}` : ""}</span>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2 text-sm text-muted-foreground">
                  {candidate.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4" />
                      <span className="truncate">{candidate.email}</span>
                    </div>
                  )}
                  {candidate.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      <span className="truncate">{candidate.location}</span>
                    </div>
                  )}
                </div>
                
                <div className="mt-4 pt-4 border-t text-xs text-muted-foreground flex justify-between">
                  <span>Added {format(new Date(candidate.createdAt), "MMM d, yyyy")}</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-muted/30 rounded-lg border border-dashed">
          <h3 className="text-lg font-medium text-foreground mb-1">No candidates</h3>
          <p className="text-sm text-muted-foreground">Candidates will appear here once added to the system.</p>
        </div>
      )}
    </div>
  );
}
