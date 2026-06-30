export default function Slide4Kanban() {
  return (
    <div
      className="w-screen h-screen overflow-hidden relative"
      style={{ backgroundColor: "#0C0F1A", fontFamily: "'Inter', sans-serif", color: "#FFFFFF" }}
    >
      <div style={{ position: "absolute", top: "5vh", left: "20vw", width: "40vw", height: "40vw", borderRadius: "50%", backgroundColor: "#7C6BF0", opacity: 0.07, filter: "blur(12vw)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: "0", right: "5vw", width: "35vw", height: "35vw", borderRadius: "50%", backgroundColor: "#4F7FFF", opacity: 0.05, filter: "blur(10vw)", pointerEvents: "none" }} />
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
          padding: "13vh 8vw 10vh 8vw",
        }}
      >
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "5vh" }}>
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
            Hiring Pipeline
          </div>
          <h2
            style={{
              fontSize: "4vw",
              fontWeight: 800,
              margin: 0,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
              textWrap: "balance",
            }}
          >
            Kanban hiring pipeline
          </h2>
        </div>

        {/* 2x2 card grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2vh 2vw", width: "100%" }}>
          {/* Card 1 */}
          <div
            style={{
              backgroundColor: "#131726",
              border: "1px solid rgba(255,255,255,0.09)",
              borderRadius: "0.8vw",
              padding: "2.5vh 2vw",
              display: "flex",
              flexDirection: "column",
              gap: "1.2vh",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.8vw" }}>
              <div style={{ width: "0.5vw", height: "3vh", backgroundColor: "#4F7FFF", borderRadius: "0.2vw" }} />
              <span style={{ fontSize: "1.3vw", fontWeight: 600 }}>Drag-and-drop stages</span>
            </div>
            <p style={{ fontSize: "1.1vw", fontWeight: 300, color: "rgba(255,255,255,0.6)", margin: 0, lineHeight: 1.5, paddingLeft: "1.3vw" }}>
              Move candidates between fully customizable pipeline stages per job
            </p>
          </div>

          {/* Card 2 */}
          <div
            style={{
              backgroundColor: "#131726",
              border: "1px solid rgba(255,255,255,0.09)",
              borderRadius: "0.8vw",
              padding: "2.5vh 2vw",
              display: "flex",
              flexDirection: "column",
              gap: "1.2vh",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.8vw" }}>
              <div style={{ width: "0.5vw", height: "3vh", backgroundColor: "#7C6BF0", borderRadius: "0.2vw" }} />
              <span style={{ fontSize: "1.3vw", fontWeight: 600 }}>Swimlane grouping</span>
            </div>
            <p style={{ fontSize: "1.1vw", fontWeight: 300, color: "rgba(255,255,255,0.6)", margin: 0, lineHeight: 1.5, paddingLeft: "1.3vw" }}>
              Optional swimlanes group candidates by source or status for faster triage
            </p>
          </div>

          {/* Card 3 */}
          <div
            style={{
              backgroundColor: "#131726",
              border: "1px solid rgba(255,255,255,0.09)",
              borderRadius: "0.8vw",
              padding: "2.5vh 2vw",
              display: "flex",
              flexDirection: "column",
              gap: "1.2vh",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.8vw" }}>
              <div style={{ width: "0.5vw", height: "3vh", backgroundColor: "#4F7FFF", borderRadius: "0.2vw" }} />
              <span style={{ fontSize: "1.3vw", fontWeight: 600 }}>Automatic status emails</span>
            </div>
            <p style={{ fontSize: "1.1vw", fontWeight: 300, color: "rgba(255,255,255,0.6)", margin: 0, lineHeight: 1.5, paddingLeft: "1.3vw" }}>
              One-click stage moves trigger status notifications to candidates
            </p>
          </div>

          {/* Card 4 */}
          <div
            style={{
              backgroundColor: "#131726",
              border: "1px solid rgba(255,255,255,0.09)",
              borderRadius: "0.8vw",
              padding: "2.5vh 2vw",
              display: "flex",
              flexDirection: "column",
              gap: "1.2vh",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.8vw" }}>
              <div style={{ width: "0.5vw", height: "3vh", backgroundColor: "#7C6BF0", borderRadius: "0.2vw" }} />
              <span style={{ fontSize: "1.3vw", fontWeight: 600 }}>Always know what's next</span>
            </div>
            <p style={{ fontSize: "1.1vw", fontWeight: 300, color: "rgba(255,255,255,0.6)", margin: 0, lineHeight: 1.5, paddingLeft: "1.3vw" }}>
              Every candidate's position is visible at a glance — no follow-up needed
            </p>
          </div>
        </div>
      </div>

      <div style={{ position: "absolute", bottom: "5vh", left: "5vw", fontSize: "0.9vw", color: "rgba(255,255,255,0.35)", letterSpacing: "0.08em" }}>TALENTFLOW, INC.</div>
      <div style={{ position: "absolute", bottom: "5vh", right: "5vw", fontSize: "0.9vw", color: "rgba(255,255,255,0.35)" }}>04 / 09</div>
    </div>
  );
}
