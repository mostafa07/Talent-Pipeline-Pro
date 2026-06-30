export default function Problem() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_94%_6%,rgba(124,59,237,0.06),transparent_45%)]" />

      <div className="absolute top-[6vh] right-[6vw] w-[2.4vw] h-[2.4vw] rounded-[0.7vw] bg-primary flex items-center justify-center">
        <span className="font-display font-extrabold text-white text-[1.1vw] tracking-tight">TF</span>
      </div>

      <div className="absolute inset-0 flex flex-col px-[8vw] pt-[8vh] pb-[8vh]">
        <div className="flex items-center gap-[0.9vw] mb-[2vh]">
          <span className="w-[0.9vw] h-[0.9vw] rounded-[0.2vw] bg-primary inline-block" />
          <span className="text-[2.2vw] font-semibold tracking-[0.22em] uppercase text-muted">Problem</span>
        </div>

        <h2 className="font-display font-extrabold text-[4.8vw] leading-[1.0] tracking-tight max-w-[62vw] [text-wrap:balance]">
          Hiring runs on scattered tools.
        </h2>
        <p className="mt-[2.4vh] text-[2.6vw] text-muted max-w-[62vw] leading-snug [text-wrap:pretty]">
          Teams juggle spreadsheets, inboxes, and disconnected apps to run a hire.
        </p>

        <div className="mt-auto grid grid-cols-3 gap-[2vw]">
          <div className="rounded-[1vw] bg-white border border-black/5 shadow-[0_2px_24px_rgba(25,18,43,0.05)] p-[1.9vw]">
            <span className="font-display font-extrabold text-[2.8vw] text-primary tracking-tight">01</span>
            <h3 className="mt-[1.2vh] font-display font-bold text-[2.4vw] tracking-tight">Lost in inboxes</h3>
            <p className="mt-[1vh] text-[2.3vw] text-muted leading-snug [text-wrap:pretty]">
              Candidates buried in email threads.
            </p>
          </div>
          <div className="rounded-[1vw] bg-white border border-black/5 shadow-[0_2px_24px_rgba(25,18,43,0.05)] p-[1.9vw]">
            <span className="font-display font-extrabold text-[2.8vw] text-primary tracking-tight">02</span>
            <h3 className="mt-[1.2vh] font-display font-bold text-[2.4vw] tracking-tight">No real pipeline</h3>
            <p className="mt-[1vh] text-[2.3vw] text-muted leading-snug [text-wrap:pretty]">
              Hiring stages live in someone's head.
            </p>
          </div>
          <div className="rounded-[1vw] bg-white border border-black/5 shadow-[0_2px_24px_rgba(25,18,43,0.05)] p-[1.9vw]">
            <span className="font-display font-extrabold text-[2.8vw] text-primary tracking-tight">03</span>
            <h3 className="mt-[1.2vh] font-display font-bold text-[2.4vw] tracking-tight">Manual work</h3>
            <p className="mt-[1vh] text-[2.3vw] text-muted leading-snug [text-wrap:pretty]">
              Notes and feedback scattered across tools.
            </p>
          </div>
        </div>
      </div>

      <span className="absolute bottom-[3.5vh] right-[6vw] text-[2.2vw] font-semibold text-muted tracking-[0.12em]">01 / 08</span>
    </div>
  );
}
