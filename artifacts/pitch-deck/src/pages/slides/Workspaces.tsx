export default function Workspaces() {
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
            Company workspaces
          </h2>
          <p className="mt-[2.4vh] text-[2.6vw] text-muted leading-snug [text-wrap:pretty]">
            Every company gets an isolated workspace with the right roles.
          </p>
          <div className="mt-[3vh] flex flex-col gap-[2vh]">
            <div className="flex items-start gap-[1.1vw]">
              <span className="mt-[1vh] w-[0.9vw] h-[0.9vw] rounded-full bg-primary shrink-0" />
              <p className="text-[2.6vw] leading-snug [text-wrap:pretty]">Multi-tenant by design, data stays per company.</p>
            </div>
            <div className="flex items-start gap-[1.1vw]">
              <span className="mt-[1vh] w-[0.9vw] h-[0.9vw] rounded-full bg-primary shrink-0" />
              <p className="text-[2.6vw] leading-snug [text-wrap:pretty]">Roles for admin, recruiter, and interviewer.</p>
            </div>
            <div className="flex items-start gap-[1.1vw]">
              <span className="mt-[1vh] w-[0.9vw] h-[0.9vw] rounded-full bg-primary shrink-0" />
              <p className="text-[2.6vw] leading-snug [text-wrap:pretty]">Switch workspaces in one click.</p>
            </div>
          </div>
        </div>

        <div className="w-[56%] h-[62vh] rounded-[1.4vw] bg-white border border-black/5 shadow-[0_20px_60px_rgba(25,18,43,0.10)] p-[2.4vw] flex flex-col justify-center">
          <span className="text-[1.3vw] font-semibold tracking-[0.18em] uppercase text-muted mb-[2.4vh]">Your workspaces</span>

          <div className="flex items-center gap-[1.3vw] rounded-[0.9vw] bg-primary text-white p-[1.4vw] shadow-[0_8px_24px_rgba(124,59,237,0.30)]">
            <div className="w-[3.4vw] h-[3.4vw] rounded-[0.7vw] bg-white/20 flex items-center justify-center font-display font-extrabold text-[1.5vw]">NW</div>
            <div className="flex-1">
              <p className="font-display font-bold text-[1.9vw] tracking-tight">Northwind Talent</p>
              <p className="text-[1.3vw] text-white/70">12 open roles · 184 candidates</p>
            </div>
            <span className="text-[1.3vw] font-semibold bg-white/20 rounded-full px-[1.1vw] py-[0.5vh]">Admin</span>
          </div>

          <div className="flex items-center gap-[1.3vw] rounded-[0.9vw] bg-bg border border-black/5 p-[1.4vw] mt-[1.8vh]">
            <div className="w-[3.4vw] h-[3.4vw] rounded-[0.7vw] bg-tint flex items-center justify-center font-display font-extrabold text-[1.5vw] text-primary">AC</div>
            <div className="flex-1">
              <p className="font-display font-bold text-[1.9vw] tracking-tight">Acme Robotics</p>
              <p className="text-[1.3vw] text-muted">5 open roles · 63 candidates</p>
            </div>
            <span className="text-[1.3vw] font-semibold text-primary bg-tint rounded-full px-[1.1vw] py-[0.5vh]">Recruiter</span>
          </div>

          <div className="flex items-center gap-[1.3vw] rounded-[0.9vw] bg-bg border border-black/5 p-[1.4vw] mt-[1.8vh]">
            <div className="w-[3.4vw] h-[3.4vw] rounded-[0.7vw] bg-tint flex items-center justify-center font-display font-extrabold text-[1.5vw] text-primary">BL</div>
            <div className="flex-1">
              <p className="font-display font-bold text-[1.9vw] tracking-tight">Blue Harbor Health</p>
              <p className="text-[1.3vw] text-muted">8 open roles · 97 candidates</p>
            </div>
            <span className="text-[1.3vw] font-semibold text-muted bg-black/5 rounded-full px-[1.1vw] py-[0.5vh]">Interviewer</span>
          </div>
        </div>
      </div>

      <span className="absolute bottom-[5vh] right-[6vw] text-[2.2vw] font-semibold text-muted tracking-[0.12em]">05 / 08</span>
    </div>
  );
}
