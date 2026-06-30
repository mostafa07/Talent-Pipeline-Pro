export default function Slide1Title() {
  return (
    <div
      className="w-screen h-screen overflow-hidden relative"
      style={{ backgroundColor: "#0C0F1A", fontFamily: "'Inter', sans-serif", color: "#FFFFFF" }}
    >
      {/* Background glow — top right */}
      <div
        style={{
          position: "absolute",
          top: "-20vh",
          right: "-10vw",
          width: "50vw",
          height: "50vw",
          borderRadius: "50%",
          backgroundColor: "#4F7FFF",
          opacity: 0.06,
          filter: "blur(8vw)",
          pointerEvents: "none",
        }}
      />
      {/* Background glow — bottom left */}
      <div
        style={{
          position: "absolute",
          bottom: "-30vh",
          left: "-15vw",
          width: "60vw",
          height: "60vw",
          borderRadius: "50%",
          backgroundColor: "#7C6BF0",
          opacity: 0.06,
          filter: "blur(10vw)",
          pointerEvents: "none",
        }}
      />
      {/* Grid overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "4vw 4vw",
          opacity: 0.5,
          pointerEvents: "none",
        }}
      />

      {/* Header — logo mark */}
      <div
        style={{
          position: "absolute",
          top: "5vh",
          left: "5vw",
          display: "flex",
          alignItems: "center",
          gap: "0.8vw",
          zIndex: 10,
        }}
      >
        <div
          style={{
            width: "2vw",
            height: "2vw",
            backgroundColor: "#4F7FFF",
            borderRadius: "0.4vw",
          }}
        />
        <span style={{ fontSize: "1.2vw", fontWeight: 700, letterSpacing: "-0.02em" }}>
          TalentFlow
        </span>
      </div>

      {/* Year */}
      <div
        style={{
          position: "absolute",
          top: "5vh",
          right: "5vw",
          fontSize: "1vw",
          fontWeight: 400,
          color: "rgba(255,255,255,0.5)",
          zIndex: 10,
        }}
      >
        2026
      </div>

      {/* Center content */}
      <div
        style={{
          position: "relative",
          zIndex: 10,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          height: "100%",
          paddingBottom: "4vh",
        }}
      >
        {/* Badge */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            padding: "0.6vh 1.2vw",
            backgroundColor: "rgba(79,127,255,0.15)",
            border: "1px solid rgba(79,127,255,0.3)",
            borderRadius: "2vw",
            color: "#4F7FFF",
            fontSize: "1vw",
            fontWeight: 600,
            marginBottom: "4vh",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          Applicant Tracking System
        </div>

        {/* Hero headline */}
        <h1
          style={{
            fontSize: "7vw",
            fontWeight: 800,
            margin: "0 0 2.5vh 0",
            lineHeight: 1.05,
            letterSpacing: "-0.04em",
            textWrap: "balance",
          }}
        >
          TalentFlow
        </h1>

        {/* Subtitle */}
        <p
          style={{
            fontSize: "2vw",
            fontWeight: 300,
            color: "rgba(255,255,255,0.7)",
            margin: "0 0 7vh 0",
            lineHeight: 1.5,
            maxWidth: "52vw",
            textWrap: "pretty",
          }}
        >
          Multi-tenant ATS SaaS for modern recruiting teams.
          Manage jobs, candidates, and hiring pipelines — all in one workspace.
        </p>

        {/* Feature pills */}
        <div style={{ display: "flex", gap: "1.5vw" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.6vw",
              padding: "1vh 1.8vw",
              backgroundColor: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "0.4vw",
              fontSize: "1.1vw",
              fontWeight: 400,
              color: "rgba(255,255,255,0.8)",
            }}
          >
            <div style={{ width: "0.5vw", height: "0.5vw", borderRadius: "50%", backgroundColor: "#4F7FFF" }} />
            Multi-Tenant
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.6vw",
              padding: "1vh 1.8vw",
              backgroundColor: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "0.4vw",
              fontSize: "1.1vw",
              fontWeight: 400,
              color: "rgba(255,255,255,0.8)",
            }}
          >
            <div style={{ width: "0.5vw", height: "0.5vw", borderRadius: "50%", backgroundColor: "#7C6BF0" }} />
            Kanban Pipeline
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.6vw",
              padding: "1vh 1.8vw",
              backgroundColor: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "0.4vw",
              fontSize: "1.1vw",
              fontWeight: 400,
              color: "rgba(255,255,255,0.8)",
            }}
          >
            <div style={{ width: "0.5vw", height: "0.5vw", borderRadius: "50%", backgroundColor: "#4F7FFF" }} />
            AI Scoring
          </div>
        </div>
      </div>

      {/* Footer */}
      <div
        style={{
          position: "absolute",
          bottom: "5vh",
          left: "5vw",
          fontSize: "0.9vw",
          fontWeight: 400,
          color: "rgba(255,255,255,0.35)",
          letterSpacing: "0.08em",
        }}
      >
        TALENTFLOW, INC.
      </div>
    </div>
  );
}
