export default function Slide5AIAnalysis() {
  return (
    <div
      className="w-screen h-screen overflow-hidden relative"
      style={{ backgroundColor: "#0C0F1A", fontFamily: "'Inter', sans-serif", color: "#FFFFFF" }}
    >
      <div style={{ position: "absolute", top: "-10vh", right: "-5vw", width: "45vw", height: "45vw", borderRadius: "50%", backgroundColor: "#4F7FFF", opacity: 0.06, filter: "blur(9vw)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: "-20vh", left: "-10vw", width: "50vw", height: "50vw", borderRadius: "50%", backgroundColor: "#7C6BF0", opacity: 0.05, filter: "blur(10vw)", pointerEvents: "none" }} />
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
            AI Scoring
          </div>

          <h2 style={{ fontSize: "4vw", fontWeight: 800, margin: 0, lineHeight: 1.1, letterSpacing: "-0.03em", textWrap: "balance" }}>
            AI candidate analysis
          </h2>

          <p style={{ fontSize: "1.4vw", fontWeight: 300, color: "rgba(255,255,255,0.7)", margin: 0, lineHeight: 1.6, textWrap: "pretty" }}>
            Score any candidate against the requirements of any open role — in seconds.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: "2.5vh", marginTop: "1vh" }}>
            <div style={{ display: "flex", gap: "1.2vw", alignItems: "flex-start" }}>
              <svg style={{ marginTop: "0.3vh", flexShrink: 0 }} width="1.4vw" height="1.4vw" viewBox="0 0 24 24" fill="none" stroke="#4F7FFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <div>
                <div style={{ fontSize: "1.3vw", fontWeight: 600, marginBottom: "0.4vh" }}>Powered by OpenAI</div>
                <div style={{ fontSize: "1.1vw", fontWeight: 300, color: "rgba(255,255,255,0.55)", lineHeight: 1.4 }}>Compares resume content to the job description automatically</div>
              </div>
            </div>
            <div style={{ display: "flex", gap: "1.2vw", alignItems: "flex-start" }}>
              <svg style={{ marginTop: "0.3vh", flexShrink: 0 }} width="1.4vw" height="1.4vw" viewBox="0 0 24 24" fill="none" stroke="#4F7FFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <div>
                <div style={{ fontSize: "1.3vw", fontWeight: 600, marginBottom: "0.4vh" }}>Ranked shortlist in seconds</div>
                <div style={{ fontSize: "1.1vw", fontWeight: 300, color: "rgba(255,255,255,0.55)", lineHeight: 1.4 }}>Recruiters see a scored list — no manual resume sifting required</div>
              </div>
            </div>
            <div style={{ display: "flex", gap: "1.2vw", alignItems: "flex-start" }}>
              <svg style={{ marginTop: "0.3vh", flexShrink: 0 }} width="1.4vw" height="1.4vw" viewBox="0 0 24 24" fill="none" stroke="#4F7FFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <div>
                <div style={{ fontSize: "1.3vw", fontWeight: 600, marginBottom: "0.4vh" }}>Versioned resume history</div>
                <div style={{ fontSize: "1.1vw", fontWeight: 300, color: "rgba(255,255,255,0.55)", lineHeight: 1.4 }}>The latest document is always used — history is preserved</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right — AI score card mockup */}
        <div style={{ flex: 1, height: "68vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div
            style={{
              width: "100%",
              backgroundColor: "#131726",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "1vw",
              boxShadow: "0 2vh 5vh rgba(0,0,0,0.5)",
              padding: "2.5vh 2vw",
              display: "flex",
              flexDirection: "column",
              gap: "2vh",
            }}
          >
            {/* Header row */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "1vw", fontWeight: 600, color: "rgba(255,255,255,0.6)", textTransform: "uppercase", letterSpacing: "0.1em" }}>AI Analysis</span>
              <div style={{ padding: "0.3vh 0.8vw", backgroundColor: "rgba(79,127,255,0.15)", border: "1px solid rgba(79,127,255,0.3)", borderRadius: "1vw", fontSize: "0.85vw", color: "#4F7FFF" }}>Senior Engineer Role</div>
            </div>

            {/* Candidate rows */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1.4vh" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "1.2vw" }}>
                <div style={{ width: "2.2vw", height: "2.2vw", borderRadius: "50%", backgroundColor: "rgba(79,127,255,0.2)", border: "1px solid rgba(79,127,255,0.3)", flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "1.05vw", fontWeight: 500, marginBottom: "0.5vh" }}>Alex Johnson</div>
                  <div style={{ height: "0.6vh", backgroundColor: "rgba(255,255,255,0.08)", borderRadius: "0.3vw", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: "92%", backgroundColor: "#4F7FFF", borderRadius: "0.3vw" }} />
                  </div>
                </div>
                <div style={{ fontSize: "1.3vw", fontWeight: 700, color: "#4F7FFF", width: "3vw", textAlign: "right" }}>92</div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "1.2vw" }}>
                <div style={{ width: "2.2vw", height: "2.2vw", borderRadius: "50%", backgroundColor: "rgba(124,107,240,0.2)", border: "1px solid rgba(124,107,240,0.3)", flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "1.05vw", fontWeight: 500, marginBottom: "0.5vh" }}>Morgan Lee</div>
                  <div style={{ height: "0.6vh", backgroundColor: "rgba(255,255,255,0.08)", borderRadius: "0.3vw", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: "78%", backgroundColor: "#7C6BF0", borderRadius: "0.3vw" }} />
                  </div>
                </div>
                <div style={{ fontSize: "1.3vw", fontWeight: 700, color: "#7C6BF0", width: "3vw", textAlign: "right" }}>78</div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "1.2vw" }}>
                <div style={{ width: "2.2vw", height: "2.2vw", borderRadius: "50%", backgroundColor: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.1)", flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "1.05vw", fontWeight: 500, marginBottom: "0.5vh" }}>Sam Rivera</div>
                  <div style={{ height: "0.6vh", backgroundColor: "rgba(255,255,255,0.08)", borderRadius: "0.3vw", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: "61%", backgroundColor: "rgba(255,255,255,0.25)", borderRadius: "0.3vw" }} />
                  </div>
                </div>
                <div style={{ fontSize: "1.3vw", fontWeight: 700, color: "rgba(255,255,255,0.5)", width: "3vw", textAlign: "right" }}>61</div>
              </div>
            </div>

            <div style={{ height: "1px", backgroundColor: "rgba(255,255,255,0.07)", marginTop: "0.5vh" }} />

            {/* Analysis summary */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1vh" }}>
              <div style={{ fontSize: "0.9vw", color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Top match — Alex Johnson</div>
              <div style={{ height: "0.7vh", width: "100%", backgroundColor: "rgba(255,255,255,0.04)", borderRadius: "0.2vw" }} />
              <div style={{ height: "0.7vh", width: "80%", backgroundColor: "rgba(255,255,255,0.04)", borderRadius: "0.2vw" }} />
              <div style={{ height: "0.7vh", width: "65%", backgroundColor: "rgba(255,255,255,0.04)", borderRadius: "0.2vw" }} />
            </div>
          </div>
        </div>
      </div>

      <div style={{ position: "absolute", bottom: "5vh", left: "5vw", fontSize: "0.9vw", color: "rgba(255,255,255,0.35)", letterSpacing: "0.08em" }}>TALENTFLOW, INC.</div>
      <div style={{ position: "absolute", bottom: "5vh", right: "5vw", fontSize: "0.9vw", color: "rgba(255,255,255,0.35)" }}>05 / 09</div>
    </div>
  );
}
