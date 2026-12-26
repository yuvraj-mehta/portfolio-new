import { lazy, Suspense, useState } from "react";
import { useMatch } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { MessageSquareMore } from "lucide-react";
import "@/styles/chat.css";

const PortfolioChat = lazy(() => import("./PortfolioChat"));

export default function ChatbotMotionFixed() {
  const [open, setOpen] = useState(false);
  const onChatPage = useMatch("/chat");
  if (onChatPage) return null;

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="chat-launcher" aria-label="Open chat" title="Ask about Yuvraj">
        <MessageSquareMore size={23} aria-hidden />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="chat-overlay" />
        <Dialog.Content className="chat-popup" aria-describedby={undefined}>
          <Dialog.Title className="sr-only">Portfolio chat</Dialog.Title>
          <Suspense fallback={<p role="status">Loading chat…</p>}>
            <PortfolioChat onClose={() => setOpen(false)} />
          </Suspense>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
