import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowRight } from "lucide-react";
import { useCandidateSignup } from "@workspace/api-client-react";
import { useCandidateAuth } from "@/lib/candidate-context";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function CandidateSignup() {
  const [, navigate] = useLocation();
  const { refresh } = useCandidateAuth();
  const signup = useCandidateSignup();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState<string | null>(null);

  const update = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    signup.mutate(
      { data: form },
      {
        onSuccess: async () => {
          await refresh();
          navigate("/portal");
        },
        onError: (err) => {
          const status = (err as { status?: number })?.status;
          setError(
            status === 409
              ? "An account with this email already exists."
              : "Could not create account. Please try again.",
          );
        },
      },
    );
  };

  return (
    <div className="min-h-screen w-full bg-background text-foreground flex flex-col">
      <header className="w-full border-b">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/portal" className="flex items-center gap-2 font-bold text-xl tracking-tight">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center text-sm">
              TF
            </div>
            <span>TalentFlow</span>
          </Link>
          <span className="text-sm text-muted-foreground">Candidate Portal</span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md p-8">
          <h1 className="text-2xl font-bold tracking-tight">Create your account</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Apply to jobs and track your applications.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">First name</label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={update("firstName")}
                  className="w-full p-2 border rounded-md bg-background"
                  required
                  autoComplete="given-name"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Last name</label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={update("lastName")}
                  className="w-full p-2 border rounded-md bg-background"
                  required
                  autoComplete="family-name"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={update("email")}
                className="w-full p-2 border rounded-md bg-background"
                required
                autoComplete="email"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Password</label>
              <input
                type="password"
                value={form.password}
                onChange={update("password")}
                className="w-full p-2 border rounded-md bg-background"
                required
                minLength={8}
                autoComplete="new-password"
              />
              <p className="text-xs text-muted-foreground">At least 8 characters.</p>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" className="w-full gap-1.5" disabled={signup.isPending}>
              {signup.isPending ? "Creating account..." : "Create account"}
              {!signup.isPending && <ArrowRight className="w-4 h-4" />}
            </Button>
          </form>

          <p className="mt-6 text-sm text-center text-muted-foreground">
            Already have an account?{" "}
            <Link href="/portal/login" className="text-primary font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </Card>
      </main>
    </div>
  );
}
