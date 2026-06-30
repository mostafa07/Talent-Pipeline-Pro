export default function Cover() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-ink font-body text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_16%_14%,rgba(124,59,237,0.55),transparent_55%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_88%_92%,rgba(157,102,244,0.32),transparent_52%)]" />

      <div className="absolute right-[11vw] top-[16vh] bottom-[16vh] w-[2px] bg-white/12" />
      <div className="absolute right-[calc(11vw-0.55vw)] top-[24vh] w-[1.2vw] h-[1.2vw] rounded-full bg-primary" />
      <div className="absolute right-[calc(11vw-0.55vw)] top-[44vh] w-[1.2vw] h-[1.2vw] rounded-full bg-accent" />
      <div className="absolute right-[calc(11vw-0.55vw)] top-[64vh] w-[1.2vw] h-[1.2vw] rounded-full bg-white/40" />

      <div className="absolute inset-0 flex flex-col justify-center px-[9vw]">
        <div className="flex items-center gap-[1.3vw] mb-[6vh]">
          <div className="w-[4.6vw] h-[4.6vw] rounded-[1.1vw] bg-primary flex items-center justify-center">
            <span className="font-display font-extrabold text-white text-[2vw] tracking-tight">TF</span>
          </div>
          <span className="font-display text-[2.4vw] font-semibold tracking-tight">TalentFlow</span>
        </div>

        <h1 className="font-display font-black text-[7vw] leading-[0.95] tracking-tight max-w-[62vw] [text-wrap:balance]">
          Manage candidates and your hiring pipeline.
        </h1>

        <p className="mt-[4.5vh] text-[2.8vw] font-medium text-white/65 max-w-[52vw] leading-snug [text-wrap:pretty]">
          A multi-tenant applicant tracking system for modern recruiting teams.
        </p>

        <div className="mt-[7vh] flex items-center gap-[1.1vw] text-[2.2vw] font-medium text-white/45">
          <span className="h-[2px] w-[3.5vw] bg-primary inline-block" />
          <span className="tracking-[0.2em] uppercase">Pitch Deck · 2026</span>
        </div>
      </div>
    </div>
  );
}
