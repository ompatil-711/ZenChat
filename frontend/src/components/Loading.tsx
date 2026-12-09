import { MessageCircleMore } from "lucide-react";

const Loading = () => {
  return (
    <div className="fixed inset-0 flex items-center justify-center min-h-screen" style={{ background: "var(--canvas)" }} role="status" aria-label="Loading">
      <div className="flex flex-col items-center gap-4">
        <span className="brand-mark !w-14 !h-14 animate-pulse"><MessageCircleMore size={26} /></span>
        <span className="eyebrow">Opening ZenChat</span>
      </div>
    </div>
  );
};

export default Loading;
