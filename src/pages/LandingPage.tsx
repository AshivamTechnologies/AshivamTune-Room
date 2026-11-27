import { ArtworkImage } from '../components/ArtworkImage';

interface LandingPageProps {
  navigate: (path: string) => void;
}

function ViolinLogo({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M18.5 3.5l2 2" />
      <path d="M19.5 4.5l-5.2 5.2" />
      <path d="M11.6 8.8c-1.8-.4-3.7.4-4.7 2-.8 1.3-.6 2.8-.2 3.9.2.6-.1 1.3-.7 1.6-1.4.8-2.3 2.3-2 4 .3 1.8 1.8 3.2 3.6 3.5 1.7.3 3.2-.6 4-2 .3-.6 1-.9 1.6-.7 1.1.4 2.6.6 3.9-.2 1.6-1 2.4-2.9 2-4.7-.3-1.4-1.3-2.2-1.8-3.2-.4-.8-.3-1.7.3-2.3l.6-.6-4.1-4.1-.6.6c-.6.6-1.5.7-2.3.3-.9-.5-1.8-1.5-3.2-1.8z" />
      <path d="M7.5 16.5l3-3" />
      <path d="M4 20l16-16" opacity="0.45" />
    </svg>
  );
}

export function LandingPage({ navigate }: LandingPageProps) {

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-white text-[#1E262B] flex flex-col justify-between">
      {/* Focused Home Page Only */}
      <section className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 py-4 sm:py-6 flex-1 flex">
        {/* Large Full Hero TuneRoom Image */}
        <div className="relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#0B1717] min-h-[560px] sm:min-h-[660px] lg:min-h-[calc(100vh-10.5rem)] flex items-end">
          <ArtworkImage
            src="/src/assets/images/hero_tuneroom_stage_1795436346925.jpg"
            alt="Listen together on the external same beat inside TuneRoom"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071414]/90 via-[#071414]/45 to-[#071414]/15" />

          <div className="relative z-10 w-full p-6 sm:p-10 lg:p-16 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl">
              <p className="text-xs sm:text-sm font-bold tracking-wide text-[#5EEAD4] mb-3">
                Synchronized Listening Rooms
              </p>
              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.08] text-balance"
                style={{ fontSize: 'clamp(2.25rem, 4.6vw, 3.85rem)' }}
              >
                Listen together on the <span className="text-[#5EEAD4]">external same beat</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
                Host your own listening room or jump straight into live sessions where every device
                hears the exact same beat in sync.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet White Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <div className="flex items-center gap-2 font-semibold text-[#1E262B]">
            <ViolinLogo className="w-4 h-4 text-[#16807B]" />
            <span>TuneRoom — Synchronized Listening Rooms</span>
          </div>
          <div className="flex items-center gap-6 font-semibold text-[#16807B]">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="hover:text-[#B3428B] cursor-pointer"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigate('/create')}
              className="hover:text-[#B3428B] cursor-pointer"
            >
              Create Room
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="hover:text-[#B3428B] cursor-pointer"
            >
              Login
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
