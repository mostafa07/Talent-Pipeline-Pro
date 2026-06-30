export default function Slide9Closing() {
  return (
    <div
      className="w-screen h-screen overflow-hidden relative"
      style={{ backgroundColor: "#0C0F1A", fontFamily: "'Inter', sans-serif", color: "#FFFFFF" }}
    >
      {/* Background glow — center */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: "60vw",
          height: "60vw",
          borderRadius: "50%",
          backgroundColor: "#4F7FFF",
          opacity: 0.07,
          filter: "blur(14vw)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: "-20vh",
          right: "-10vw",
          width: "40vw",
          height: "40vw",
          borderRadius: "50%",
          backgroundColor: "#7C6BF0",
          opacity: 0.08,
          filter: "blur(9vw)",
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

      {/* Header */}
      <div style={{ position: "absolute", top: "5vh", left: "5vw", display: "flex", alignItems: "center", gap: "0.8vw", zIndex: 10 }}>
        <div style={{ width: "2vw", height: "2vw", backgroundColor: "#4F7FFF", borderRadius: "0.4vw" }} />
        <span style={{ fontSize: "1.2vw", fontWeight: 700, letterSpacing: "-0.02em" }}>TalentFlow</span>
      </div>
      <div style={{ position: "absolute", top: "5vh", right: "5vw", fontSize: "1vw", color: "rgba(255,255,255,0.5)", zIndex: 10 }}>2026</div>

      {/* Center content — glassmorphism card */}
      <div
        style={{
          position: "relative",
          zIndex: 10,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100%",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            maxWidth: "58vw",
            padding: "5vh 5vw",
            backgroundColor: "rgba(19,23,38,0.6)",
            backdropFilter: "blur(2vw)",
            border: "1px solid rgba(255,255,255,0.09)",
            borderRadius: "1.5vw",
            boxShadow: "0 4vh 8vh rgba(0,0,0,0.4)",
          }}
        >
          {/* Logo mark large */}
          <div
            style={{
              width: "4vw",
              height: "4vw",
              backgroundColor: "#4F7FFF",
              borderRadius: "0.9vw",
              marginBottom: "3vh",
            }}
          />

          <h2
            style={{
              fontSize: "5.5vw",
              fontWeight: 800,
              margin: "0 0 2.5vh 0",
              lineHeight: 1.05,
              letterSpacing: "-0.04em",
            }}
          >
            TalentFlow
          </h2>

          <p
            style={{
              fontSize: "1.8vw",
              fontWeight: 300,
              color: "rgba(255,255,255,0.7)",
              margin: "0 0 5vh 0",
              lineHeight: 1.5,
              maxWidth: "42vw",
              textWrap: "balance",
            }}
          >
            Built for recruiting teams who move fast.
          </p>

          <div
            style={{
              height: "1px",
              width: "40%",
              backgroundColor: "rgba(255,255,255,0.1)",
              marginBottom: "3vh",
            }}
          />

          <p
            style={{
              fontSize: "1.2vw",
              fontWeight: 400,
              color: "rgba(255,255,255,0.45)",
              margin: 0,
              letterSpacing: "0.02em",
            }}
          >
            Open for feedback
          </p>
        </div>
      </div>

      {/* Footer */}
      <div style={{ position: "absolute", bottom: "5vh", left: "5vw", fontSize: "0.9vw", color: "rgba(255,255,255,0.35)", letterSpacing: "0.08em" }}>
        TALENTFLOW, INC.
      </div>
      <div style={{ position: "absolute", bottom: "5vh", right: "5vw", fontSize: "0.9vw", color: "rgba(255,255,255,0.35)" }}>
        09 / 09
      </div>
    </div>
  );
}
