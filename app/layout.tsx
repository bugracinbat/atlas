import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "ATLAS | Infrastructure scenario intelligence",
  description: "Explore schematic global infrastructure, test hypothetical network changes and compare transparent economic scenarios. No live forecasts or routing.",
  applicationName: "ATLAS",
  openGraph: {title:"ATLAS — The world, interconnected.",description:"An interactive infrastructure and economic scenario explorer.",type:"website"},
};
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body>{children}</body></html>;
}
