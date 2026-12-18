import type { Metadata } from "next";
import "./globals.css";
const publicSite="https://bugracinbat.github.io/atlas/";
const isPublicDemo=process.env.NEXT_PUBLIC_ATLAS_STATIC_DEMO==="1";
const previewImage={url:publicSite+"atlas-social-preview.png",width:1280,height:640,alt:"ATLAS infrastructure intelligence: the real WebGL globe displaying a fictional Caspian corridor"};
export const metadata: Metadata = {
  title: "ATLAS | Infrastructure scenario intelligence",
  description: "Explore schematic global infrastructure, test hypothetical network changes and compare transparent economic scenarios. No live forecasts or routing.",
  applicationName: "ATLAS",
  openGraph: {title:"ATLAS — The world, interconnected.",description:"An interactive infrastructure and economic scenario explorer.",type:"website",...(isPublicDemo?{url:publicSite,images:[previewImage]}:{})},
  ...(isPublicDemo?{twitter:{card:"summary_large_image" as const,title:"ATLAS | Infrastructure scenario intelligence",description:"Explore hypothetical infrastructure networks and reproducible economic scenarios.",images:[previewImage.url]}}:{}),
};
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  const staticDemo=process.env.NEXT_PUBLIC_ATLAS_STATIC_DEMO==="1";
  // Pages cannot serve custom response headers. Meta CSP covers resource loading,
  // but frame-ancestors and other header-only directives remain server-mode features.
  return <html lang="en">{staticDemo&&<head><meta httpEquiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"/><meta name="referrer" content="no-referrer"/></head>}<body>{children}</body></html>;
}
