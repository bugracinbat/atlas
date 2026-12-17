import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "ATLAS | Global infrastructure simulator",
  description: "Explore geographic networks and transparent infrastructure scenarios.",
};
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body>{children}</body></html>;
}
