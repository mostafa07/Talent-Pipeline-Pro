export default function Slide3WhatItDoes() {
  return (
    <div
      className="w-screen h-screen overflow-hidden relative"
      style={{ backgroundColor: "#0C0F1A", fontFamily: "'Inter', sans-serif", color: "#FFFFFF" }}
    >
      <div style={{ position: "absolute", top: "-20vh", right: "-10vw", width: "50vw", height: "50vw", borderRadius: "50%", backgroundColor: "#4F7FFF", opacity: 0.05, filter: "blur(8vw)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: "-30vh", left: "-15vw", width: "60vw", height: "60vw", borderRadius: "50%", backgroundColor: "#7C6BF0", opacity: 0.05, filter: "blur(10vw)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)", backgroundSize: "4vw 4vw", opacity: 0.5, pointerEvents: "none" }} />

      {/* Header */}
      <div style={{ position: "absolute", top: "5vh", left: "5vw", display: "flex", alignItems: "center", gap: "0.8vw", zIndex: 10 }}>
        <div style={{ width: "2vw", height: "2vw", backgroundColor: "#4F7FFF", borderRadius: "0.4vw" }} />
        <span style={{ fontSize: "1.2vw", fontWeight: 700, letterSpacing: "-0.02em" }}>TalentFlow</span>
      </div>
      <div style={{ position: "absolute", top: "5vh", right: "5vw", fontSize: "1vw", color: "rgba(255,255,255,0.5)", zIndex: 10 }}>2026</div>

      {/* Two-column layout */}
      <div
        style={{
          position: "relative",
          zIndex: 10,
          display: "flex",
          alignItems: "center",
          gap: "6vw",
          height: "100%",
          padding: "14vh 7vw 10vh 7vw",
        }}
      >
        {/* Left — text */}
        <div style={{ flex: "0 0 44vw", display: "flex", flexDirection: "column", gap: "3vh" }}>
          <div
            style={{
              alignSelf: "flex-start",
              padding: "0.5vh 1vw",
              backgroundColor: "rgba(79,127,255,0.15)",
              border: "1px solid rgba(79,127,255,0.3)",
              borderRadius: "2vw",
              color: "#4F7FFF",
              fontSize: "0.9vw",
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
            }}
          >
            The Product
          </div>

          <h2 style={{ fontSize: "4vw", fontWeight: 800, margin: 0, lineHeight: 1.1, letterSpacing: "-0.03em", textWrap: "balance" }}>
            One workspace.{" "}
            <span style={{ color: "rgba(255,255,255,0.45)" }}>Every hire.</span>
          </h2>

          <p style={{ fontSize: "1.4vw", fontWeight: 300, color: "rgba(255,255,255,0.7)", margin: 0, lineHeight: 1.6, textWrap: "pretty" }}>
            A shared workspace per company with role-based access for admins, recruiters, and interviewers.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: "2.5vh", marginTop: "1vh" }}>
            <div style={{ display: "flex", gap: "1.2vw", alignItems: "flex-start" }}>
              <svg style={{ marginTop: "0.3vh", flexShrink: 0 }} width="1.4vw" height="1.4vw" viewBox="0 0 24 24" fill="none" stroke="#7C6BF0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <div>
                <div style={{ fontSize: "1.3vw", fontWeight: 600, marginBottom: "0.4vh" }}>Job posts with custom pipeline stages</div>
                <div style={{ fontSize: "1.1vw", fontWeight: 300, color: "rgba(255,255,255,0.55)", lineHeight: 1.4 }}>Post openings, define stage sequences, track status at a glance</div>
              </div>
            </div>
            <div style={{ display: "flex", gap: "1.2vw", alignItems: "flex-start" }}>
              <svg style={{ marginTop: "0.3vh", flexShrink: 0 }} width="1.4vw" height="1.4vw" viewBox="0 0 24 24" fill="none" stroke="#7C6BF0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <div>
                <div style={{ fontSize: "1.3vw", fontWeight: 600, marginBottom: "0.4vh" }}>Kanban board from application to offer</div>
                <div style={{ fontSize: "1.1vw", fontWeight: 300, color: "rgba(255,255,255,0.55)", lineHeight: 1.4 }}>Drag candidates through stages with one view of every open role</div>
              </div>
            </div>
            <div style={{ display: "flex", gap: "1.2vw", alignItems: "flex-start" }}>
              <svg style={{ marginTop: "0.3vh", flexShrink: 0 }} width="1.4vw" height="1.4vw" viewBox="0 0 24 24" fill="none" stroke="#7C6BF0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <div>
                <div style={{ fontSize: "1.3vw", fontWeight: 600, marginBottom: "0.4vh" }}>Notes, interviews, and structured feedback</div>
                <div style={{ fontSize: "1.1vw", fontWeight: 300, color: "rgba(255,255,255,0.55)", lineHeight: 1.4 }}>Collaborate per application — everyone sees the full picture</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right — UI mockup */}
        <div style={{ flex: 1, height: "68vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div
            style={{
              width: "100%",
              height: "100%",
              backgroundColor: "#131726",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "1vw",
              boxShadow: "0 2vh 5vh rgba(0,0,0,0.5)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {/* Mock titlebar */}
            <div style={{ padding: "1.2vw 1.5vw", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: "0.5vw" }}>
              <div style={{ width: "0.7vw", height: "0.7vw", borderRadius: "50%", backgroundColor: "#FF5F56" }} />
              <div style={{ width: "0.7vw", height: "0.7vw", borderRadius: "50%", backgroundColor: "#FFBD2E" }} />
              <div style={{ width: "0.7vw", height: "0.7vw", borderRadius: "50%", backgroundColor: "#27C93F" }} />
              <div style={{ marginLeft: "1vw", fontSize: "0.85vw", color: "rgba(255,255,255,0.35)" }}>TalentFlow — Acme Corp</div>
            </div>
            {/* Sidebar + content */}
            <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
              {/* Sidebar */}
              <div style={{ width: "20%", borderRight: "1px solid rgba(255,255,255,0.05)", padding: "1.5vh 1vw", display: "flex", flexDirection: "column", gap: "1.2vh" }}>
                <div style={{ height: "1.5vh", width: "70%", backgroundColor: "rgba(79,127,255,0.3)", borderRadius: "0.2vw" }} />
                <div style={{ height: "1.5vh", width: "85%", backgroundColor: "rgba(255,255,255,0.05)", borderRadius: "0.2vw" }} />
                <div style={{ height: "1.5vh", width: "60%", backgroundColor: "rgba(255,255,255,0.05)", borderRadius: "0.2vw" }} />
                <div style={{ height: "1.5vh", width: "75%", backgroundColor: "rgba(255,255,255,0.05)", borderRadius: "0.2vw" }} />
              </div>
              {/* Main area */}
              <div style={{ flex: 1, padding: "1.5vh 1.5vw", display: "flex", flexDirection: "column", gap: "1.5vh" }}>
                <div style={{ height: "1.5vh", width: "35%", backgroundColor: "rgba(255,255,255,0.08)", borderRadius: "0.2vw" }} />
                <div style={{ display: "flex", gap: "1vw" }}>
                  <div style={{ flex: 1, backgroundColor: "rgba(79,127,255,0.12)", border: "1px solid rgba(79,127,255,0.2)", borderRadius: "0.5vw", padding: "1.2vh 1vw" }}>
                    <div style={{ height: "1.2vh", width: "60%", backgroundColor: "rgba(255,255,255,0.15)", borderRadius: "0.2vw", marginBottom: "1vh" }} />
                    <div style={{ height: "1vh", width: "80%", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: "0.2vw" }} />
                  </div>
                  <div style={{ flex: 1, backgroundColor: "rgba(124,107,240,0.1)", border: "1px solid rgba(124,107,240,0.2)", borderRadius: "0.5vw", padding: "1.2vh 1vw" }}>
                    <div style={{ height: "1.2vh", width: "50%", backgroundColor: "rgba(255,255,255,0.15)", borderRadius: "0.2vw", marginBottom: "1vh" }} />
                    <div style={{ height: "1vh", width: "70%", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: "0.2vw" }} />
                  </div>
                </div>
                <div style={{ flex: 1, backgroundColor: "rgba(255,255,255,0.02)", border: "1px dashed rgba(255,255,255,0.08)", borderRadius: "0.5vw" }} />
                <div style={{ display: "flex", flexDirection: "column", gap: "0.8vh" }}>
                  <div style={{ height: "1vh", width: "100%", backgroundColor: "rgba(255,255,255,0.05)", borderRadius: "0.2vw" }} />
                  <div style={{ height: "1vh", width: "75%", backgroundColor: "rgba(255,255,255,0.03)", borderRadius: "0.2vw" }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ position: "absolute", bottom: "5vh", left: "5vw", fontSize: "0.9vw", color: "rgba(255,255,255,0.35)", letterSpacing: "0.08em" }}>TALENTFLOW, INC.</div>
      <div style={{ position: "absolute", bottom: "5vh", right: "5vw", fontSize: "0.9vw", color: "rgba(255,255,255,0.35)" }}>03 / 09</div>
    </div>
  );
}
