import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { RealtimeProvider } from "@/context/RealtimeContext";
import QueryProvider from "@/components/providers/QueryProvider";
import NextTopLoader from "nextjs-toploader";
import ThemeSync from "@/components/providers/ThemeSync";
import { themeInitScript } from "@/lib/theme";

export const metadata: Metadata = {
  title: "CollabDen",
  description: "CollabDen Platform",
  icons: {
    icon: "/Green-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
    <head>
      {/* Anti-flicker theme */}
      <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
    </head>
      <body
        className="antialiased relative overflow-x-hidden" 
      >
        <QueryProvider>
          <AuthProvider>
            <RealtimeProvider>
              <ThemeSync />
              <NextTopLoader
                color="#73BF44"
                initialPosition={0.08}
                crawlSpeed={200}
                height={3}
                crawl={true}
                showSpinner={false}
                easing="ease"
                speed={200}
                shadow="0 0 10px #73BF44, 0 0 5px #73BF44"
              />
              <div className="content-wrapper">
                {children}
              </div>
            </RealtimeProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
