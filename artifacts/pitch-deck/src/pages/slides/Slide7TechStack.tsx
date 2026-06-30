export default function Slide7TechStack() {
  return (
    <div
      className="w-screen h-screen overflow-hidden relative"
      style={{ backgroundColor: "#0C0F1A", fontFamily: "'Inter', sans-serif", color: "#FFFFFF" }}
    >
      <div style={{ position: "absolute", top: "-10vh", right: "10vw", width: "45vw", height: "45vw", borderRadius: "50%", backgroundColor: "#4F7FFF", opacity: 0.06, filter: "blur(10vw)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: "-15vh", left: "5vw", width: "40vw", height: "40vw", borderRadius: "50%", backgroundColor: "#7C6BF0", opacity: 0.05, filter: "blur(9vw)", pointerEvents: "none" }} />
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
          alignItems: "flex-start",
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
            Engineering
          </div>
          <h2 style={{ fontSize: "4vw", fontWeight: 800, margin: 0, lineHeight: 1.1, letterSpacing: "-0.03em" }}>
            Tech stack
          </h2>
        </div>

        {/* 2x2 category grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2vh 3vw", width: "100%" }}>
          {/* API & Server */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5vh" }}>
            <div style={{ fontSize: "1vw", fontWeight: 600, color: "#4F7FFF", textTransform: "uppercase", letterSpacing: "0.12em" }}>API &amp; Server</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.8vw" }}>
              <span style={{ padding: "0.7vh 1.2vw", backgroundColor: "#131726", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.4vw", fontSize: "1.1vw", fontWeight: 400, color: "rgba(255,255,255,0.8)" }}>Node.js 24</span>
              <span style={{ padding: "0.7vh 1.2vw", backgroundColor: "#131726", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.4vw", fontSize: "1.1vw", fontWeight: 400, color: "rgba(255,255,255,0.8)" }}>Express 5</span>
              <span style={{ padding: "0.7vh 1.2vw", backgroundColor: "#131726", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.4vw", fontSize: "1.1vw", fontWeight: 400, color: "rgba(255,255,255,0.8)" }}>TypeScript 5.9</span>
              <span style={{ padding: "0.7vh 1.2vw", backgroundColor: "#131726", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.4vw", fontSize: "1.1vw", fontWeight: 400, color: "rgba(255,255,255,0.8)" }}>Zod v4</span>
            </div>
          </div>

          {/* Database */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5vh" }}>
            <div style={{ fontSize: "1vw", fontWeight: 600, color: "#7C6BF0", textTransform: "uppercase", letterSpacing: "0.12em" }}>Database</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.8vw" }}>
              <span style={{ padding: "0.7vh 1.2vw", backgroundColor: "#131726", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.4vw", fontSize: "1.1vw", fontWeight: 400, color: "rgba(255,255,255,0.8)" }}>PostgreSQL</span>
              <span style={{ padding: "0.7vh 1.2vw", backgroundColor: "#131726", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.4vw", fontSize: "1.1vw", fontWeight: 400, color: "rgba(255,255,255,0.8)" }}>Drizzle ORM</span>
              <span style={{ padding: "0.7vh 1.2vw", backgroundColor: "#131726", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.4vw", fontSize: "1.1vw", fontWeight: 400, color: "rgba(255,255,255,0.8)" }}>drizzle-zod</span>
            </div>
          </div>

          {/* Frontend */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5vh" }}>
            <div style={{ fontSize: "1vw", fontWeight: 600, color: "#4F7FFF", textTransform: "uppercase", letterSpacing: "0.12em" }}>Frontend &amp; Mobile</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.8vw" }}>
              <span style={{ padding: "0.7vh 1.2vw", backgroundColor: "#131726", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.4vw", fontSize: "1.1vw", fontWeight: 400, color: "rgba(255,255,255,0.8)" }}>React + Vite</span>
              <span style={{ padding: "0.7vh 1.2vw", backgroundColor: "#131726", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.4vw", fontSize: "1.1vw", fontWeight: 400, color: "rgba(255,255,255,0.8)" }}>shadcn/ui</span>
              <span style={{ padding: "0.7vh 1.2vw", backgroundColor: "#131726", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.4vw", fontSize: "1.1vw", fontWeight: 400, color: "rgba(255,255,255,0.8)" }}>Expo</span>
              <span style={{ padding: "0.7vh 1.2vw", backgroundColor: "#131726", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.4vw", fontSize: "1.1vw", fontWeight: 400, color: "rgba(255,255,255,0.8)" }}>dnd-kit</span>
            </div>
          </div>

          {/* AI & Codegen */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5vh" }}>
            <div style={{ fontSize: "1vw", fontWeight: 600, color: "#7C6BF0", textTransform: "uppercase", letterSpacing: "0.12em" }}>AI &amp; Codegen</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.8vw" }}>
              <span style={{ padding: "0.7vh 1.2vw", backgroundColor: "#131726", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.4vw", fontSize: "1.1vw", fontWeight: 400, color: "rgba(255,255,255,0.8)" }}>OpenAI</span>
              <span style={{ padding: "0.7vh 1.2vw", backgroundColor: "#131726", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.4vw", fontSize: "1.1vw", fontWeight: 400, color: "rgba(255,255,255,0.8)" }}>OpenAPI spec</span>
              <span style={{ padding: "0.7vh 1.2vw", backgroundColor: "#131726", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.4vw", fontSize: "1.1vw", fontWeight: 400, color: "rgba(255,255,255,0.8)" }}>Orval codegen</span>
              <span style={{ padding: "0.7vh 1.2vw", backgroundColor: "#131726", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.4vw", fontSize: "1.1vw", fontWeight: 400, color: "rgba(255,255,255,0.8)" }}>React Query</span>
            </div>
          </div>
        </div>

        {/* Bottom divider note */}
        <div style={{ marginTop: "4vh", display: "flex", alignItems: "center", gap: "1.5vw" }}>
          <div style={{ height: "1px", flex: 1, backgroundColor: "rgba(255,255,255,0.07)" }} />
          <span style={{ fontSize: "1.05vw", fontWeight: 300, color: "rgba(255,255,255,0.4)" }}>pnpm workspaces monorepo · contract-first API · OpenID Connect auth</span>
          <div style={{ height: "1px", flex: 1, backgroundColor: "rgba(255,255,255,0.07)" }} />
        </div>
      </div>

      <div style={{ position: "absolute", bottom: "5vh", left: "5vw", fontSize: "0.9vw", color: "rgba(255,255,255,0.35)", letterSpacing: "0.08em" }}>TALENTFLOW, INC.</div>
      <div style={{ position: "absolute", bottom: "5vh", right: "5vw", fontSize: "0.9vw", color: "rgba(255,255,255,0.35)" }}>07 / 09</div>
    </div>
  );
}
