export default function Slide6MultiTenant() {
  return (
    <div
      className="w-screen h-screen overflow-hidden relative"
      style={{ backgroundColor: "#0C0F1A", fontFamily: "'Inter', sans-serif", color: "#FFFFFF" }}
    >
      <div style={{ position: "absolute", top: "10vh", left: "20vw", width: "40vw", height: "40vw", borderRadius: "50%", backgroundColor: "#7C6BF0", opacity: 0.07, filter: "blur(12vw)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: "5vh", right: "10vw", width: "35vw", height: "35vw", borderRadius: "50%", backgroundColor: "#4F7FFF", opacity: 0.05, filter: "blur(10vw)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)", backgroundSize: "4vw 4vw", opacity: 0.5, pointerEvents: "none" }} />

      <div style={{ position: "absolute", top: "5vh", left: "5vw", display: "flex", alignItems: "center", gap: "0.8vw", zIndex: 10 }}>
        <div style={{ width: "2vw", height: "2vw", backgroundColor: "#4F7FFF", borderRadius: "0.4vw" }} />
        <span style={{ fontSize: "1.2vw", fontWeight: 700, letterSpacing: "-0.02em" }}>TalentFlow</span>
      </div>
      <div style={{ position: "absolute", top: "5vh", right: "5vw", fontSize: "1vw", color: "rgba(255,255,255,0.5)", zIndex: 10 }}>2026</div>

      <div
        style={{
          position: "relative",
          zIndex: 10,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          height: "100%",
          padding: "13vh 7vw 10vh 7vw",
        }}
      >
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "5vh", width: "100%" }}>
          <div
            style={{
              display: "inline-block",
              padding: "0.5vh 1vw",
              backgroundColor: "rgba(79,127,255,0.15)",
              border: "1px solid rgba(79,127,255,0.3)",
              borderRadius: "2vw",
              color: "#4F7FFF",
              fontSize: "0.9vw",
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              marginBottom: "2.5vh",
            }}
          >
            Architecture
          </div>
          <h2 style={{ fontSize: "4vw", fontWeight: 800, margin: 0, lineHeight: 1.1, letterSpacing: "-0.03em" }}>
            Multi-tenant architecture
          </h2>
        </div>

        {/* Three columns */}
        <div style={{ display: "flex", gap: "2vw", width: "100%", alignItems: "stretch" }}>
          {/* Col 1 — Admin */}
          <div
            style={{
              flex: 1,
              backgroundColor: "#131726",
              border: "1px solid rgba(79,127,255,0.2)",
              borderRadius: "0.8vw",
              padding: "2.5vh 1.8vw",
              display: "flex",
              flexDirection: "column",
              gap: "1.5vh",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.8vw" }}>
              <div style={{ width: "2.2vw", height: "2.2vw", backgroundColor: "rgba(79,127,255,0.2)", border: "1px solid rgba(79,127,255,0.4)", borderRadius: "0.4vw", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="1.1vw" height="1.1vw" viewBox="0 0 24 24" fill="none" stroke="#4F7FFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
                </svg>
              </div>
              <span style={{ fontSize: "1.2vw", fontWeight: 700, color: "#4F7FFF" }}>Admin</span>
            </div>
            <div style={{ height: "1px", backgroundColor: "rgba(79,127,255,0.15)" }} />
            <div style={{ display: "flex", flexDirection: "column", gap: "1.2vh" }}>
              <div style={{ fontSize: "1.05vw", fontWeight: 300, color: "rgba(255,255,255,0.7)", lineHeight: 1.4 }}>Manages team members and company workspace</div>
              <div style={{ fontSize: "1.05vw", fontWeight: 300, color: "rgba(255,255,255,0.7)", lineHeight: 1.4 }}>Assigns roles and controls access</div>
              <div style={{ fontSize: "1.05vw", fontWeight: 300, color: "rgba(255,255,255,0.7)", lineHeight: 1.4 }}>Full visibility across all jobs and candidates</div>
            </div>
          </div>

          {/* Col 2 — Recruiter */}
          <div
            style={{
              flex: 1,
              backgroundColor: "#131726",
              border: "1px solid rgba(124,107,240,0.2)",
              borderRadius: "0.8vw",
              padding: "2.5vh 1.8vw",
              display: "flex",
              flexDirection: "column",
              gap: "1.5vh",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.8vw" }}>
              <div style={{ width: "2.2vw", height: "2.2vw", backgroundColor: "rgba(124,107,240,0.2)", border: "1px solid rgba(124,107,240,0.4)", borderRadius: "0.4vw", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="1.1vw" height="1.1vw" viewBox="0 0 24 24" fill="none" stroke="#7C6BF0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-4 0v2" /><path d="M8 7V5a2 2 0 0 0-4 0v2" />
                </svg>
              </div>
              <span style={{ fontSize: "1.2vw", fontWeight: 700, color: "#7C6BF0" }}>Recruiter</span>
            </div>
            <div style={{ height: "1px", backgroundColor: "rgba(124,107,240,0.15)" }} />
            <div style={{ display: "flex", flexDirection: "column", gap: "1.2vh" }}>
              <div style={{ fontSize: "1.05vw", fontWeight: 300, color: "rgba(255,255,255,0.7)", lineHeight: 1.4 }}>Creates and manages job posts</div>
              <div style={{ fontSize: "1.05vw", fontWeight: 300, color: "rgba(255,255,255,0.7)", lineHeight: 1.4 }}>Adds candidates and moves them through stages</div>
              <div style={{ fontSize: "1.05vw", fontWeight: 300, color: "rgba(255,255,255,0.7)", lineHeight: 1.4 }}>Runs AI scoring and sends candidate emails</div>
            </div>
          </div>

          {/* Col 3 — Interviewer */}
          <div
            style={{
              flex: 1,
              backgroundColor: "#131726",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "0.8vw",
              padding: "2.5vh 1.8vw",
              display: "flex",
              flexDirection: "column",
              gap: "1.5vh",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.8vw" }}>
              <div style={{ width: "2.2vw", height: "2.2vw", backgroundColor: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "0.4vw", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="1.1vw" height="1.1vw" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <span style={{ fontSize: "1.2vw", fontWeight: 700, color: "rgba(255,255,255,0.7)" }}>Interviewer</span>
            </div>
            <div style={{ height: "1px", backgroundColor: "rgba(255,255,255,0.07)" }} />
            <div style={{ display: "flex", flexDirection: "column", gap: "1.2vh" }}>
              <div style={{ fontSize: "1.05vw", fontWeight: 300, color: "rgba(255,255,255,0.7)", lineHeight: 1.4 }}>Reviews assigned applications</div>
              <div style={{ fontSize: "1.05vw", fontWeight: 300, color: "rgba(255,255,255,0.7)", lineHeight: 1.4 }}>Submits structured feedback per candidate</div>
              <div style={{ fontSize: "1.05vw", fontWeight: 300, color: "rgba(255,255,255,0.7)", lineHeight: 1.4 }}>No access to pipeline management</div>
            </div>
          </div>
        </div>

        {/* Bottom note */}
        <div style={{ marginTop: "3vh", padding: "1.5vh 2vw", backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: "0.5vw", alignSelf: "stretch" }}>
          <p style={{ fontSize: "1.1vw", fontWeight: 300, color: "rgba(255,255,255,0.5)", margin: 0, textAlign: "center", lineHeight: 1.5 }}>
            All data is scoped by company — no cross-tenant leakage by design. Auth via Replit OpenID Connect.
          </p>
        </div>
      </div>

      <div style={{ position: "absolute", bottom: "5vh", left: "5vw", fontSize: "0.9vw", color: "rgba(255,255,255,0.35)", letterSpacing: "0.08em" }}>TALENTFLOW, INC.</div>
      <div style={{ position: "absolute", bottom: "5vh", right: "5vw", fontSize: "0.9vw", color: "rgba(255,255,255,0.35)" }}>06 / 09</div>
    </div>
  );
}
