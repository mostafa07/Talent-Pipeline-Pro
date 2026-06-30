export default function Slide2Problem() {
  return (
    <div
      className="w-screen h-screen overflow-hidden relative"
      style={{ backgroundColor: "#0C0F1A", fontFamily: "'Inter', sans-serif", color: "#FFFFFF" }}
    >
      {/* Background glow — top right */}
      <div
        style={{
          position: "absolute",
          top: "-15vh",
          right: "-10vw",
          width: "45vw",
          height: "45vw",
          borderRadius: "50%",
          backgroundColor: "#7C6BF0",
          opacity: 0.06,
          filter: "blur(10vw)",
          pointerEvents: "none",
        }}
      />
      {/* Background glow — bottom left */}
      <div
        style={{
          position: "absolute",
          bottom: "-20vh",
          left: "-10vw",
          width: "40vw",
          height: "40vw",
          borderRadius: "50%",
          backgroundColor: "#4F7FFF",
          opacity: 0.05,
          filter: "blur(8vw)",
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
        <div style={{ width: "2vw", height: "2vw", backgroundColor: "#4F7FFF", borderRadius: "0.4vw" }} />
        <span style={{ fontSize: "1.2vw", fontWeight: 700, letterSpacing: "-0.02em" }}>TalentFlow</span>
      </div>
      <div
        style={{
          position: "absolute",
          top: "5vh",
          right: "5vw",
          fontSize: "1vw",
          color: "rgba(255,255,255,0.5)",
          zIndex: 10,
        }}
      >
        2026
      </div>

      {/* Main content — two columns */}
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
        {/* Left column — text */}
        <div style={{ flex: "0 0 48vw", display: "flex", flexDirection: "column", gap: "3.5vh" }}>
          <div
            style={{
              display: "inline-block",
              alignSelf: "flex-start",
              padding: "0.5vh 1vw",
              backgroundColor: "rgba(124,107,240,0.15)",
              border: "1px solid rgba(124,107,240,0.3)",
              borderRadius: "2vw",
              color: "#7C6BF0",
              fontSize: "0.9vw",
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
            }}
          >
            The Challenge
          </div>

          <h2
            style={{
              fontSize: "4.5vw",
              fontWeight: 800,
              margin: 0,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
              textWrap: "balance",
            }}
          >
            Recruiting is fragmented.
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "2.2vh" }}>
            <div style={{ display: "flex", gap: "1.2vw", alignItems: "flex-start" }}>
              <div
                style={{
                  marginTop: "0.4vh",
                  width: "0.4vw",
                  height: "0.4vw",
                  borderRadius: "50%",
                  backgroundColor: "#7C6BF0",
                  flexShrink: 0,
                  marginLeft: "0.2vw",
                  marginRight: "0.4vw",
                  alignSelf: "center",
                }}
              />
              <p style={{ fontSize: "1.5vw", fontWeight: 300, color: "rgba(255,255,255,0.75)", margin: 0, lineHeight: 1.5, textWrap: "pretty" }}>
                Recruiting tools are scattered across spreadsheets, email threads, and disconnected apps
              </p>
            </div>
            <div style={{ display: "flex", gap: "1.2vw", alignItems: "flex-start" }}>
              <div
                style={{
                  width: "0.4vw",
                  height: "0.4vw",
                  borderRadius: "50%",
                  backgroundColor: "#7C6BF0",
                  flexShrink: 0,
                  marginLeft: "0.2vw",
                  marginRight: "0.4vw",
                  alignSelf: "center",
                }}
              />
              <p style={{ fontSize: "1.5vw", fontWeight: 300, color: "rgba(255,255,255,0.75)", margin: 0, lineHeight: 1.5, textWrap: "pretty" }}>
                No single view of where every candidate stands
              </p>
            </div>
            <div style={{ display: "flex", gap: "1.2vw", alignItems: "flex-start" }}>
              <div
                style={{
                  width: "0.4vw",
                  height: "0.4vw",
                  borderRadius: "50%",
                  backgroundColor: "#7C6BF0",
                  flexShrink: 0,
                  marginLeft: "0.2vw",
                  marginRight: "0.4vw",
                  alignSelf: "center",
                }}
              />
              <p style={{ fontSize: "1.5vw", fontWeight: 300, color: "rgba(255,255,255,0.75)", margin: 0, lineHeight: 1.5, textWrap: "pretty" }}>
                Teams lose context when switching between candidates, roles, and interviewers
              </p>
            </div>
            <div style={{ display: "flex", gap: "1.2vw", alignItems: "flex-start" }}>
              <div
                style={{
                  width: "0.4vw",
                  height: "0.4vw",
                  borderRadius: "50%",
                  backgroundColor: "#7C6BF0",
                  flexShrink: 0,
                  marginLeft: "0.2vw",
                  marginRight: "0.4vw",
                  alignSelf: "center",
                }}
              />
              <p style={{ fontSize: "1.5vw", fontWeight: 300, color: "rgba(255,255,255,0.75)", margin: 0, lineHeight: 1.5, textWrap: "pretty" }}>
                Coordination across recruiters, interviewers, and hiring managers breaks down
              </p>
            </div>
          </div>
        </div>

        {/* Right column — abstract mockup of fragmented tools */}
        <div style={{ flex: 1, height: "68vh", display: "flex", flexDirection: "column", gap: "1.5vh", position: "relative" }}>
          {/* Disconnected tool cards */}
          <div
            style={{
              backgroundColor: "#131726",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "0.8vw",
              padding: "1.5vh 1.5vw",
              display: "flex",
              flexDirection: "column",
              gap: "1vh",
              opacity: 0.7,
              transform: "rotate(-1deg)",
            }}
          >
            <div style={{ fontSize: "0.9vw", color: "rgba(255,255,255,0.4)", letterSpacing: "0.06em", textTransform: "uppercase" }}>Spreadsheet</div>
            <div style={{ height: "0.7vw", width: "80%", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: "0.2vw" }} />
            <div style={{ height: "0.7vw", width: "60%", backgroundColor: "rgba(255,255,255,0.04)", borderRadius: "0.2vw" }} />
            <div style={{ height: "0.7vw", width: "70%", backgroundColor: "rgba(255,255,255,0.04)", borderRadius: "0.2vw" }} />
          </div>
          <div
            style={{
              backgroundColor: "#131726",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "0.8vw",
              padding: "1.5vh 1.5vw",
              display: "flex",
              flexDirection: "column",
              gap: "1vh",
              opacity: 0.6,
              transform: "rotate(1.5deg)",
              marginLeft: "2vw",
            }}
          >
            <div style={{ fontSize: "0.9vw", color: "rgba(255,255,255,0.4)", letterSpacing: "0.06em", textTransform: "uppercase" }}>Email Thread</div>
            <div style={{ height: "0.7vw", width: "90%", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: "0.2vw" }} />
            <div style={{ height: "0.7vw", width: "55%", backgroundColor: "rgba(255,255,255,0.04)", borderRadius: "0.2vw" }} />
          </div>
          <div
            style={{
              backgroundColor: "#131726",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "0.8vw",
              padding: "1.5vh 1.5vw",
              display: "flex",
              flexDirection: "column",
              gap: "1vh",
              opacity: 0.5,
              transform: "rotate(-0.5deg)",
              marginLeft: "1vw",
            }}
          >
            <div style={{ fontSize: "0.9vw", color: "rgba(255,255,255,0.4)", letterSpacing: "0.06em", textTransform: "uppercase" }}>Calendar App</div>
            <div style={{ height: "0.7vw", width: "70%", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: "0.2vw" }} />
            <div style={{ height: "0.7vw", width: "85%", backgroundColor: "rgba(255,255,255,0.04)", borderRadius: "0.2vw" }} />
            <div style={{ height: "0.7vw", width: "50%", backgroundColor: "rgba(255,255,255,0.04)", borderRadius: "0.2vw" }} />
          </div>
          <div
            style={{
              backgroundColor: "#131726",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "0.8vw",
              padding: "1.5vh 1.5vw",
              display: "flex",
              flexDirection: "column",
              gap: "1vh",
              opacity: 0.4,
              transform: "rotate(2deg)",
              marginLeft: "-1vw",
            }}
          >
            <div style={{ fontSize: "0.9vw", color: "rgba(255,255,255,0.4)", letterSpacing: "0.06em", textTransform: "uppercase" }}>Notes Doc</div>
            <div style={{ height: "0.7vw", width: "65%", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: "0.2vw" }} />
            <div style={{ height: "0.7vw", width: "75%", backgroundColor: "rgba(255,255,255,0.04)", borderRadius: "0.2vw" }} />
          </div>
          {/* Cross/disconnect indicator */}
          <div
            style={{
              position: "absolute",
              bottom: "2vh",
              right: "1vw",
              fontSize: "1vw",
              color: "rgba(255,255,255,0.25)",
              letterSpacing: "0.05em",
            }}
          >
            No single source of truth
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ position: "absolute", bottom: "5vh", left: "5vw", fontSize: "0.9vw", color: "rgba(255,255,255,0.35)", letterSpacing: "0.08em" }}>
        TALENTFLOW, INC.
      </div>
      <div style={{ position: "absolute", bottom: "5vh", right: "5vw", fontSize: "0.9vw", color: "rgba(255,255,255,0.35)", letterSpacing: "0.05em" }}>
        02 / 09
      </div>
    </div>
  );
}
