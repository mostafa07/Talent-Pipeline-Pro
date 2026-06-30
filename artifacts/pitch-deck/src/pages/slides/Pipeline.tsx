export default function Pipeline() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_96%_50%,rgba(124,59,237,0.06),transparent_45%)]" />

      <div className="absolute top-[6vh] right-[6vw] w-[2.4vw] h-[2.4vw] rounded-[0.7vw] bg-primary flex items-center justify-center">
        <span className="font-display font-extrabold text-white text-[1.1vw] tracking-tight">TF</span>
      </div>

      <div className="absolute inset-0 flex items-center px-[8vw]">
        <div className="w-[44%] pr-[3vw]">
          <div className="flex items-center gap-[0.9vw] mb-[2.2vh]">
            <span className="w-[0.9vw] h-[0.9vw] rounded-[0.2vw] bg-primary inline-block" />
            <span className="text-[2.2vw] font-semibold tracking-[0.22em] uppercase text-muted">Feature</span>
          </div>
          <h2 className="font-display font-extrabold text-[4.6vw] leading-[1.0] tracking-tight [text-wrap:balance]">
            The pipeline board
          </h2>
          <p className="mt-[2.4vh] text-[2.6vw] text-muted leading-snug [text-wrap:pretty]">
            A Kanban view of every candidate, organized how your team hires.
          </p>

          <div className="mt-[4vh] flex flex-col gap-[2.4vh]">
            <div className="flex items-start gap-[1.1vw]">
              <span className="mt-[1vh] w-[0.9vw] h-[0.9vw] rounded-full bg-primary shrink-0" />
              <p className="text-[2.6vw] leading-snug [text-wrap:pretty]"><span className="font-bold">Drag-and-drop</span> across custom stages.</p>
            </div>
            <div className="flex items-start gap-[1.1vw]">
              <span className="mt-[1vh] w-[0.9vw] h-[0.9vw] rounded-full bg-primary shrink-0" />
              <p className="text-[2.6vw] leading-snug [text-wrap:pretty]"><span className="font-bold">Swimlanes</span> group by source or status.</p>
            </div>
            <div className="flex items-start gap-[1.1vw]">
              <span className="mt-[1vh] w-[0.9vw] h-[0.9vw] rounded-full bg-primary shrink-0" />
              <p className="text-[2.6vw] leading-snug [text-wrap:pretty]"><span className="font-bold">Status changes</span> trigger candidate emails.</p>
            </div>
          </div>
        </div>

        <div className="w-[56%] h-[66vh] rounded-[1.4vw] bg-white border border-black/5 shadow-[0_20px_60px_rgba(25,18,43,0.10)] p-[2vw] flex gap-[1.4vw]">
          <div className="flex-1 flex flex-col">
            <div className="flex items-center justify-between mb-[1.6vh]">
              <span className="font-display font-bold text-[1.5vw] tracking-tight">Applied</span>
              <span className="text-[1.2vw] font-semibold text-muted bg-tint rounded-full px-[0.9vw] py-[0.2vh]">4</span>
            </div>
            <div className="rounded-[0.7vw] bg-bg border border-black/5 p-[1vw] mb-[1.3vh]">
              <p className="font-semibold text-[1.4vw]">Maya Chen</p>
              <span className="inline-block mt-[0.8vh] text-[1.1vw] font-medium text-primary bg-tint rounded-full px-[0.8vw] py-[0.2vh]">LinkedIn</span>
            </div>
            <div className="rounded-[0.7vw] bg-bg border border-black/5 p-[1vw]">
              <p className="font-semibold text-[1.4vw]">Tom Reyes</p>
              <span className="inline-block mt-[0.8vh] text-[1.1vw] font-medium text-primary bg-tint rounded-full px-[0.8vw] py-[0.2vh]">Referral</span>
            </div>
          </div>

          <div className="flex-1 flex flex-col">
            <div className="flex items-center justify-between mb-[1.6vh]">
              <span className="font-display font-bold text-[1.5vw] tracking-tight">Screen</span>
              <span className="text-[1.2vw] font-semibold text-muted bg-tint rounded-full px-[0.9vw] py-[0.2vh]">2</span>
            </div>
            <div className="rounded-[0.7vw] bg-primary text-white p-[1vw] mb-[1.3vh] shadow-[0_8px_24px_rgba(124,59,237,0.30)]">
              <p className="font-semibold text-[1.4vw]">Priya Nair</p>
              <span className="inline-block mt-[0.8vh] text-[1.1vw] font-medium text-white bg-white/20 rounded-full px-[0.8vw] py-[0.2vh]">Match 87</span>
            </div>
            <div className="rounded-[0.7vw] bg-bg border border-black/5 p-[1vw]">
              <p className="font-semibold text-[1.4vw]">Leo Park</p>
              <span className="inline-block mt-[0.8vh] text-[1.1vw] font-medium text-primary bg-tint rounded-full px-[0.8vw] py-[0.2vh]">Career site</span>
            </div>
          </div>

          <div className="flex-1 flex flex-col">
            <div className="flex items-center justify-between mb-[1.6vh]">
              <span className="font-display font-bold text-[1.5vw] tracking-tight">Interview</span>
              <span className="text-[1.2vw] font-semibold text-muted bg-tint rounded-full px-[0.9vw] py-[0.2vh]">1</span>
            </div>
            <div className="rounded-[0.7vw] bg-bg border border-black/5 p-[1vw]">
              <p className="font-semibold text-[1.4vw]">Sara Okafor</p>
              <span className="inline-block mt-[0.8vh] text-[1.1vw] font-medium text-primary bg-tint rounded-full px-[0.8vw] py-[0.2vh]">Final round</span>
            </div>
          </div>
        </div>
      </div>

      <span className="absolute bottom-[5vh] right-[6vw] text-[2.2vw] font-semibold text-muted tracking-[0.12em]">03 / 08</span>
    </div>
  );
}
