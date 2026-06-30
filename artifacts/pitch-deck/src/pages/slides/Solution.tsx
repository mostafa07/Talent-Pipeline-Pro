export default function Solution() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_6%_94%,rgba(124,59,237,0.07),transparent_45%)]" />

      <div className="absolute top-[6vh] right-[6vw] w-[2.4vw] h-[2.4vw] rounded-[0.7vw] bg-primary flex items-center justify-center">
        <span className="font-display font-extrabold text-white text-[1.1vw] tracking-tight">TF</span>
      </div>

      <div className="absolute inset-0 flex flex-col px-[8vw] pt-[8vh] pb-[8vh]">
        <div className="flex items-center gap-[0.9vw] mb-[2vh]">
          <span className="w-[0.9vw] h-[0.9vw] rounded-[0.2vw] bg-primary inline-block" />
          <span className="text-[2.2vw] font-semibold tracking-[0.22em] uppercase text-muted">Solution</span>
        </div>

        <h2 className="font-display font-extrabold text-[4.8vw] leading-[1.0] tracking-tight max-w-[64vw] [text-wrap:balance]">
          One workspace for the whole hire.
        </h2>
        <p className="mt-[2.4vh] text-[2.6vw] text-muted max-w-[64vw] leading-snug [text-wrap:pretty]">
          Every job, candidate, and hiring decision in a single shared system.
        </p>

        <div className="mt-auto grid grid-cols-4 gap-[1.6vw]">
          <div className="rounded-[1vw] bg-tint p-[1.7vw]">
            <div className="w-[3vw] h-[3vw] rounded-[0.7vw] bg-primary flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-[1.7vw] h-[1.7vw]" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="5" height="16" rx="1" /><rect x="10" y="4" width="5" height="11" rx="1" /><rect x="17" y="4" width="4" height="14" rx="1" /></svg>
            </div>
            <h3 className="mt-[1.4vh] font-display font-bold text-[2.3vw] tracking-tight">Pipeline board</h3>
            <p className="mt-[0.8vh] text-[2.2vw] text-muted leading-snug [text-wrap:pretty]">Drag and drop candidates.</p>
          </div>
          <div className="rounded-[1vw] bg-tint p-[1.7vw]">
            <div className="w-[3vw] h-[3vw] rounded-[0.7vw] bg-primary flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-[1.7vw] h-[1.7vw]" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3z" /><path d="M18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8z" /></svg>
            </div>
            <h3 className="mt-[1.4vh] font-display font-bold text-[2.3vw] tracking-tight">AI analysis</h3>
            <p className="mt-[0.8vh] text-[2.2vw] text-muted leading-snug [text-wrap:pretty]">Score against the role.</p>
          </div>
          <div className="rounded-[1vw] bg-tint p-[1.7vw]">
            <div className="w-[3vw] h-[3vw] rounded-[0.7vw] bg-primary flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-[1.7vw] h-[1.7vw]" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21V7l7-4 7 4v14" /><path d="M3 21h18" /><path d="M9 21v-5h2v5" /><path d="M7 9h.01M11 9h.01M7 13h.01M11 13h.01" /></svg>
            </div>
            <h3 className="mt-[1.4vh] font-display font-bold text-[2.3vw] tracking-tight">Workspaces</h3>
            <p className="mt-[0.8vh] text-[2.2vw] text-muted leading-snug [text-wrap:pretty]">One space per company.</p>
          </div>
          <div className="rounded-[1vw] bg-tint p-[1.7vw]">
            <div className="w-[3vw] h-[3vw] rounded-[0.7vw] bg-primary flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-[1.7vw] h-[1.7vw]" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="7" y="2" width="10" height="20" rx="2.5" /><path d="M11 18h2" /></svg>
            </div>
            <h3 className="mt-[1.4vh] font-display font-bold text-[2.3vw] tracking-tight">Mobile</h3>
            <p className="mt-[0.8vh] text-[2.2vw] text-muted leading-snug [text-wrap:pretty]">Run from anywhere.</p>
          </div>
        </div>
      </div>

      <span className="absolute bottom-[3.5vh] right-[6vw] text-[2.2vw] font-semibold text-muted tracking-[0.12em]">02 / 08</span>
    </div>
  );
}
