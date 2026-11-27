import { ArtworkImage } from '../components/ArtworkImage';
import { RoomDashboardSection } from '../components/RoomDashboardSection';

interface DashboardPageProps {
  navigate: (path: string) => void;
}

export function DashboardPage({ navigate }: DashboardPageProps) {
  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-[#071414] overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 top-16 z-0" aria-hidden="true">
        <ArtworkImage
          src="/src/assets/images/hero_listening_studio_1795433897305.jpg"
          alt=""
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-[#071414]/72" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <RoomDashboardSection
          navigate={navigate}
          title="Listening Rooms"
          subtitle="Join an active session by code, explore public rooms, or launch your own."
          headingTag="h1"
        />
      </div>
    </div>
  );
}
