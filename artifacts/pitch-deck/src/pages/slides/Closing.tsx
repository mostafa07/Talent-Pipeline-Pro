export default function Closing() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-ink font-body text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_18%,rgba(124,59,237,0.5),transparent_55%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_88%,rgba(157,102,244,0.3),transparent_52%)]" />

      <div className="absolute left-[9vw] top-[18vh] bottom-[18vh] w-[2px] bg-white/12" />
      <div className="absolute left-[calc(9vw-0.55vw)] top-[26vh] w-[1.2vw] h-[1.2vw] rounded-full bg-primary" />
      <div className="absolute left-[calc(9vw-0.55vw)] top-[50vh] w-[1.2vw] h-[1.2vw] rounded-full bg-accent" />
      <div className="absolute left-[calc(9vw-0.55vw)] top-[74vh] w-[1.2vw] h-[1.2vw] rounded-full bg-white/40" />

      <div className="absolute inset-0 flex flex-col justify-center pl-[14vw] pr-[9vw]">
        <div className="flex items-center gap-[1.2vw] mb-[5vh]">
          <div className="w-[4vw] h-[4vw] rounded-[1vw] bg-primary flex items-center justify-center">
            <span className="font-display font-extrabold text-white text-[1.7vw] tracking-tight">TF</span>
          </div>
          <span className="font-display text-[2.4vw] font-semibold tracking-tight">TalentFlow</span>
        </div>

        <h2 className="font-display font-black text-[6.4vw] leading-[0.98] tracking-tight max-w-[66vw] [text-wrap:balance]">
          Start hiring on one pipeline.
        </h2>
        <p className="mt-[4vh] text-[2.8vw] font-medium text-white/65 max-w-[56vw] leading-snug [text-wrap:pretty]">
          Manage candidates and your hiring pipeline, from first application to final offer.
        </p>

        <div className="mt-[7vh] flex items-center gap-[1.1vw] text-[2.2vw] font-semibold">
          <span className="h-[2px] w-[3.5vw] bg-primary inline-block" />
          <span className="text-white/80">talentflow.app</span>
        </div>
      </div>
    </div>
  );
}
