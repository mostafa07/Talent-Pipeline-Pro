export default function AiAnalysis() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_4%_50%,rgba(124,59,237,0.06),transparent_45%)]" />

      <div className="absolute top-[6vh] right-[6vw] w-[2.4vw] h-[2.4vw] rounded-[0.7vw] bg-primary flex items-center justify-center">
        <span className="font-display font-extrabold text-white text-[1.1vw] tracking-tight">TF</span>
      </div>

      <div className="absolute inset-0 flex items-center px-[8vw]">
        <div className="w-[52%] h-[64vh] rounded-[1.4vw] bg-white border border-black/5 shadow-[0_20px_60px_rgba(25,18,43,0.10)] p-[2.6vw] flex flex-col justify-center mr-[3vw]">
          <span className="text-[1.3vw] font-semibold tracking-[0.18em] uppercase text-muted">Example candidate · Priya Nair</span>
          <div className="mt-[3vh] flex items-center gap-[3vw]">
            <div className="relative w-[15vw] h-[15vw] shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="44" fill="none" stroke="#f2ecfd" strokeWidth="9" />
                <circle cx="50" cy="50" r="44" fill="none" stroke="#7c3bed" strokeWidth="9" strokeLinecap="round" strokeDasharray="240.6 276.5" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display font-black text-[4.4vw] tracking-tight leading-none text-primary">87</span>
                <span className="text-[1.2vw] font-semibold text-muted tracking-[0.15em] uppercase mt-[0.6vh]">Match</span>
              </div>
            </div>
            <div className="flex-1 flex flex-col gap-[2.2vh]">
              <div>
                <div className="flex items-center justify-between text-[1.5vw] font-semibold mb-[0.9vh]"><span>Skills fit</span><span className="text-primary">Strong</span></div>
                <div className="h-[1.2vh] rounded-full bg-tint overflow-hidden"><div className="h-full w-[90%] bg-primary rounded-full" /></div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[1.5vw] font-semibold mb-[0.9vh]"><span>Experience</span><span className="text-primary">Strong</span></div>
                <div className="h-[1.2vh] rounded-full bg-tint overflow-hidden"><div className="h-full w-[82%] bg-primary rounded-full" /></div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[1.5vw] font-semibold mb-[0.9vh]"><span>Domain gap</span><span className="text-muted">Watch</span></div>
                <div className="h-[1.2vh] rounded-full bg-tint overflow-hidden"><div className="h-full w-[48%] bg-accent rounded-full" /></div>
              </div>
            </div>
          </div>
        </div>

        <div className="w-[48%]">
          <div className="flex items-center gap-[0.9vw] mb-[2.2vh]">
            <span className="w-[0.9vw] h-[0.9vw] rounded-[0.2vw] bg-primary inline-block" />
            <span className="text-[2.2vw] font-semibold tracking-[0.22em] uppercase text-muted">Feature</span>
          </div>
          <h2 className="font-display font-extrabold text-[4.6vw] leading-[1.0] tracking-tight [text-wrap:balance]">
            AI candidate analysis
          </h2>
          <p className="mt-[2.4vh] text-[2.6vw] text-muted leading-snug [text-wrap:pretty]">
            Score every candidate against a job's requirements, before the first call.
          </p>
          <div className="mt-[3vh] flex flex-col gap-[2vh]">
            <div className="flex items-start gap-[1.1vw]">
              <span className="mt-[1vh] w-[0.9vw] h-[0.9vw] rounded-full bg-primary shrink-0" />
              <p className="text-[2.6vw] leading-snug [text-wrap:pretty]">A match score grounded in resume and role.</p>
            </div>
            <div className="flex items-start gap-[1.1vw]">
              <span className="mt-[1vh] w-[0.9vw] h-[0.9vw] rounded-full bg-primary shrink-0" />
              <p className="text-[2.6vw] leading-snug [text-wrap:pretty]">Clear strengths and gaps, not a black box.</p>
            </div>
            <div className="flex items-start gap-[1.1vw]">
              <span className="mt-[1vh] w-[0.9vw] h-[0.9vw] rounded-full bg-primary shrink-0" />
              <p className="text-[2.6vw] leading-snug [text-wrap:pretty]">Refine drafts with follow-up prompts.</p>
            </div>
          </div>
        </div>
      </div>

      <span className="absolute bottom-[5vh] right-[6vw] text-[2.2vw] font-semibold text-muted tracking-[0.12em]">04 / 08</span>
    </div>
  );
}
