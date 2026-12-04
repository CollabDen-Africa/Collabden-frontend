import React from "react";
import AmbientBackground from "@/components/layout/AmbientBackground";

export default function StandaloneLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full relative font-sans bg-background text-foreground overflow-x-hidden">
      
      <AmbientBackground />

      {/* Relative container */}
      <main className="relative z-10 w-full max-w-[1600px] mx-auto min-h-screen px-4 md:px-8 flex flex-col">
        {children}
      </main>
      
    </div>
  );
}