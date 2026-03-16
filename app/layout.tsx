import type { Metadata } from "next";
import "./globals.css";
import { Instrument_Sans } from "next/font/google";
import { cn } from "@/lib/utils";
import { Providers } from "@/components/providers";
import { TooltipProvider } from "@/components/ui/tooltip";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Cloud Organizer",
  description: "Project & Business Management Platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("font-sans light", instrumentSans.variable)} suppressHydrationWarning>
      <body className="antialiased admin-theme bg-background text-foreground">
        <Providers>
          <TooltipProvider>{children}</TooltipProvider>
        </Providers>
      </body>
    </html>
  );
}
