'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';
import ChatLauncher from '@/components/ai/ChatLauncher';

const ChatPanel = dynamic(() => import('@/components/ai/ChatPanel'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[600px] sm:w-[390px] sm:rounded-3xl sm:border sm:border-border/80">
      <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" />
    </div>
  ),
});

export default function GroceryAssistant() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const openPanel = useCallback(() => {
    setMounted(true);
    setOpen(true);
  }, []);

  const closePanel = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    const onOpenEvent = () => openPanel();
    window.addEventListener('gb:open-ai', onOpenEvent);

    const syncHash = () => {
      if (window.location.hash === '#ai-assistant') openPanel();
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);

    return () => {
      window.removeEventListener('gb:open-ai', onOpenEvent);
      window.removeEventListener('hashchange', syncHash);
    };
  }, [openPanel]);

  return (
    <>
      {!open && <ChatLauncher onOpen={openPanel} />}
      {mounted && <ChatPanel open={open} onClose={closePanel} />}
    </>
  );
}
