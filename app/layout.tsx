import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "ATLAS | Infrastructure scenario intelligence",
  description: "Explore schematic global infrastructure, test hypothetical network changes and compare transparent economic scenarios. No live forecasts or routing.",
  applicationName: "ATLAS",
  openGraph: {title:"ATLAS — The world, interconnected.",description:"An interactive infrastructure and economic scenario explorer.",type:"website"},
};
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  const staticDemo=process.env.NEXT_PUBLIC_ATLAS_STATIC_DEMO==="1";
  // Pages cannot serve custom response headers. Meta CSP covers resource loading,
  // but frame-ancestors and other header-only directives remain server-mode features.
  return <html lang="en">{staticDemo&&<head><meta httpEquiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"/><meta name="referrer" content="no-referrer"/></head>}<body>{children}</body></html>;
}
