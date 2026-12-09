import type { ReactNode } from "react";
import { SocketProvider } from "@/context/SocketContext";

export default function ChatLayout({ children }: { children: ReactNode }) {
  return <SocketProvider>{children}</SocketProvider>;
}
