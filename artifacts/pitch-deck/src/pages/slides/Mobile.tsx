export default function Mobile() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_104%,rgba(124,59,237,0.07),transparent_45%)]" />

      <div className="absolute top-[6vh] right-[6vw] w-[2.4vw] h-[2.4vw] rounded-[0.7vw] bg-primary flex items-center justify-center">
        <span className="font-display font-extrabold text-white text-[1.1vw] tracking-tight">TF</span>
      </div>

      <div className="absolute inset-0 flex items-center px-[8vw]">
        <div className="w-[56%] pr-[4vw]">
          <div className="flex items-center gap-[0.9vw] mb-[2.2vh]">
            <span className="w-[0.9vw] h-[0.9vw] rounded-[0.2vw] bg-primary inline-block" />
            <span className="text-[2.2vw] font-semibold tracking-[0.22em] uppercase text-muted">Feature</span>
          </div>
          <h2 className="font-display font-extrabold text-[4.6vw] leading-[1.0] tracking-tight [text-wrap:balance]">
            The mobile companion
          </h2>
          <p className="mt-[2.4vh] text-[2.6vw] text-muted leading-snug [text-wrap:pretty]">
            The same hiring pipeline in your pocket, away from your desk.
          </p>
          <div className="mt-[3vh] flex flex-col gap-[2vh]">
            <div className="flex items-start gap-[1.1vw]">
              <span className="mt-[1vh] w-[0.9vw] h-[0.9vw] rounded-full bg-primary shrink-0" />
              <p className="text-[2.6vw] leading-snug [text-wrap:pretty]">Review and move candidates on the live pipeline.</p>
            </div>
            <div className="flex items-start gap-[1.1vw]">
              <span className="mt-[1vh] w-[0.9vw] h-[0.9vw] rounded-full bg-primary shrink-0" />
              <p className="text-[2.6vw] leading-snug [text-wrap:pretty]">Create jobs and add candidates on the go.</p>
            </div>
            <div className="flex items-start gap-[1.1vw]">
              <span className="mt-[1vh] w-[0.9vw] h-[0.9vw] rounded-full bg-primary shrink-0" />
              <p className="text-[2.6vw] leading-snug [text-wrap:pretty]">Customize stages and switch workspaces.</p>
            </div>
          </div>
        </div>

        <div className="w-[44%] flex justify-center">
          <div className="relative w-[20vw] h-[64vh] rounded-[2.4vw] bg-ink p-[0.7vw] shadow-[0_24px_70px_rgba(25,18,43,0.30)]">
            <div className="absolute left-1/2 -translate-x-1/2 top-[1.4vh] w-[5vw] h-[1.5vh] rounded-full bg-white/15 z-10" />
            <div className="w-full h-full rounded-[1.9vw] bg-bg overflow-hidden flex flex-col">
              <div className="bg-primary px-[1.6vw] pt-[4.4vh] pb-[2.4vh]">
                <p className="text-white/70 text-[1.2vw] font-semibold tracking-wide">Northwind Talent</p>
                <p className="text-white font-display font-extrabold text-[2.2vw] tracking-tight">Pipeline</p>
              </div>
              <div className="flex-1 p-[1.4vw] flex flex-col gap-[1.6vh]">
                <div className="rounded-[0.9vw] bg-white border border-black/5 p-[1.2vw]">
                  <div className="flex items-center justify-between"><span className="font-semibold text-[1.4vw]">Applied</span><span className="text-[1.1vw] font-semibold text-primary bg-tint rounded-full px-[0.8vw]">4</span></div>
                  <div className="mt-[1vh] h-[0.9vh] rounded-full bg-tint overflow-hidden"><div className="h-full w-[70%] bg-primary rounded-full" /></div>
                </div>
                <div className="rounded-[0.9vw] bg-white border border-black/5 p-[1.2vw]">
                  <div className="flex items-center justify-between"><span className="font-semibold text-[1.4vw]">Screen</span><span className="text-[1.1vw] font-semibold text-primary bg-tint rounded-full px-[0.8vw]">2</span></div>
                  <div className="mt-[1vh] h-[0.9vh] rounded-full bg-tint overflow-hidden"><div className="h-full w-[40%] bg-primary rounded-full" /></div>
                </div>
                <div className="rounded-[0.9vw] bg-white border border-black/5 p-[1.2vw]">
                  <div className="flex items-center justify-between"><span className="font-semibold text-[1.4vw]">Interview</span><span className="text-[1.1vw] font-semibold text-primary bg-tint rounded-full px-[0.8vw]">1</span></div>
                  <div className="mt-[1vh] h-[0.9vh] rounded-full bg-tint overflow-hidden"><div className="h-full w-[22%] bg-primary rounded-full" /></div>
                </div>
                <div className="mt-auto rounded-[0.9vw] bg-ink text-white p-[1.2vw] flex items-center gap-[0.9vw]">
                  <div className="w-[2.2vw] h-[2.2vw] rounded-[0.5vw] bg-primary flex items-center justify-center font-display font-extrabold text-[1vw]">TF</div>
                  <span className="text-[1.3vw] font-semibold">Add candidate</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <span className="absolute bottom-[5vh] right-[6vw] text-[2.2vw] font-semibold text-muted tracking-[0.12em]">06 / 08</span>
    </div>
  );
}
