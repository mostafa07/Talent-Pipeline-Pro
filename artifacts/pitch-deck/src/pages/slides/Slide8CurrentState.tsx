export default function Slide8CurrentState() {
  return (
    <div
      className="w-screen h-screen overflow-hidden relative"
      style={{ backgroundColor: "#0C0F1A", fontFamily: "'Inter', sans-serif", color: "#FFFFFF" }}
    >
      <div style={{ position: "absolute", top: "5vh", left: "15vw", width: "40vw", height: "40vw", borderRadius: "50%", backgroundColor: "#4F7FFF", opacity: 0.06, filter: "blur(11vw)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: "-10vh", right: "5vw", width: "35vw", height: "35vw", borderRadius: "50%", backgroundColor: "#7C6BF0", opacity: 0.05, filter: "blur(9vw)", pointerEvents: "none" }} />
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
          height: "100%",
          padding: "13vh 7vw 10vh 7vw",
        }}
      >
        {/* Header */}
        <div style={{ marginBottom: "5vh" }}>
          <div
            style={{
              display: "inline-block",
              padding: "0.5vh 1vw",
              backgroundColor: "rgba(124,107,240,0.15)",
              border: "1px solid rgba(124,107,240,0.3)",
              borderRadius: "2vw",
              color: "#7C6BF0",
              fontSize: "0.9vw",
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              marginBottom: "2.5vh",
            }}
          >
            Status
          </div>
          <h2 style={{ fontSize: "4vw", fontWeight: 800, margin: 0, lineHeight: 1.1, letterSpacing: "-0.03em" }}>
            Current state
          </h2>
        </div>

        {/* Two-column status list */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2.2vh 4vw", flex: 1 }}>
          {/* Item 1 — done */}
          <div style={{ display: "flex", gap: "1.2vw", alignItems: "flex-start" }}>
            <div style={{ marginTop: "0.4vh", width: "1.4vw", height: "1.4vw", borderRadius: "50%", backgroundColor: "rgba(79,127,255,0.2)", border: "1px solid rgba(79,127,255,0.5)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <svg width="0.8vw" height="0.8vw" viewBox="0 0 24 24" fill="none" stroke="#4F7FFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div>
              <div style={{ fontSize: "1.25vw", fontWeight: 600, marginBottom: "0.4vh" }}>Jobs, candidates, and pipeline stages</div>
              <div style={{ fontSize: "1.05vw", fontWeight: 300, color: "rgba(255,255,255,0.55)" }}>Fully operational</div>
            </div>
          </div>

          {/* Item 2 — done */}
          <div style={{ display: "flex", gap: "1.2vw", alignItems: "flex-start" }}>
            <div style={{ marginTop: "0.4vh", width: "1.4vw", height: "1.4vw", borderRadius: "50%", backgroundColor: "rgba(79,127,255,0.2)", border: "1px solid rgba(79,127,255,0.5)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <svg width="0.8vw" height="0.8vw" viewBox="0 0 24 24" fill="none" stroke="#4F7FFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div>
              <div style={{ fontSize: "1.25vw", fontWeight: 600, marginBottom: "0.4vh" }}>Kanban board with drag-and-drop</div>
              <div style={{ fontSize: "1.05vw", fontWeight: 300, color: "rgba(255,255,255,0.55)" }}>Live and functional</div>
            </div>
          </div>

          {/* Item 3 — done */}
          <div style={{ display: "flex", gap: "1.2vw", alignItems: "flex-start" }}>
            <div style={{ marginTop: "0.4vh", width: "1.4vw", height: "1.4vw", borderRadius: "50%", backgroundColor: "rgba(79,127,255,0.2)", border: "1px solid rgba(79,127,255,0.5)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <svg width="0.8vw" height="0.8vw" viewBox="0 0 24 24" fill="none" stroke="#4F7FFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div>
              <div style={{ fontSize: "1.25vw", fontWeight: 600, marginBottom: "0.4vh" }}>AI candidate scoring</div>
              <div style={{ fontSize: "1.05vw", fontWeight: 300, color: "rgba(255,255,255,0.55)" }}>Integrated via OpenAI</div>
            </div>
          </div>

          {/* Item 4 — done */}
          <div style={{ display: "flex", gap: "1.2vw", alignItems: "flex-start" }}>
            <div style={{ marginTop: "0.4vh", width: "1.4vw", height: "1.4vw", borderRadius: "50%", backgroundColor: "rgba(79,127,255,0.2)", border: "1px solid rgba(79,127,255,0.5)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <svg width="0.8vw" height="0.8vw" viewBox="0 0 24 24" fill="none" stroke="#4F7FFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div>
              <div style={{ fontSize: "1.25vw", fontWeight: 600, marginBottom: "0.4vh" }}>Notes, interviews, and feedback</div>
              <div style={{ fontSize: "1.05vw", fontWeight: 300, color: "rgba(255,255,255,0.55)" }}>Role-based, per application</div>
            </div>
          </div>

          {/* Item 5 — in progress */}
          <div style={{ display: "flex", gap: "1.2vw", alignItems: "flex-start" }}>
            <div style={{ marginTop: "0.4vh", width: "1.4vw", height: "1.4vw", borderRadius: "50%", backgroundColor: "rgba(124,107,240,0.15)", border: "1px solid rgba(124,107,240,0.4)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <div style={{ width: "0.5vw", height: "0.5vw", borderRadius: "50%", backgroundColor: "#7C6BF0" }} />
            </div>
            <div>
              <div style={{ fontSize: "1.25vw", fontWeight: 600, marginBottom: "0.4vh" }}>Email notifications on stage moves</div>
              <div style={{ fontSize: "1.05vw", fontWeight: 300, color: "rgba(255,255,255,0.55)" }}>Delivery provider integration pending</div>
            </div>
          </div>

          {/* Item 6 — in progress */}
          <div style={{ display: "flex", gap: "1.2vw", alignItems: "flex-start" }}>
            <div style={{ marginTop: "0.4vh", width: "1.4vw", height: "1.4vw", borderRadius: "50%", backgroundColor: "rgba(124,107,240,0.15)", border: "1px solid rgba(124,107,240,0.4)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <div style={{ width: "0.5vw", height: "0.5vw", borderRadius: "50%", backgroundColor: "#7C6BF0" }} />
            </div>
            <div>
              <div style={{ fontSize: "1.25vw", fontWeight: 600, marginBottom: "0.4vh" }}>Mobile app</div>
              <div style={{ fontSize: "1.05vw", fontWeight: 300, color: "rgba(255,255,255,0.55)" }}>Pipeline view and candidate management in progress</div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ position: "absolute", bottom: "5vh", left: "5vw", fontSize: "0.9vw", color: "rgba(255,255,255,0.35)", letterSpacing: "0.08em" }}>TALENTFLOW, INC.</div>
      <div style={{ position: "absolute", bottom: "5vh", right: "5vw", fontSize: "0.9vw", color: "rgba(255,255,255,0.35)" }}>08 / 09</div>
    </div>
  );
}
