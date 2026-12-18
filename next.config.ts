import type { NextConfig } from "next";
const dev=process.env.NODE_ENV==="development";
// Static Next.js hydration and style attributes still require inline allowances.
// Production does not permit unsafe-eval, remote scripts or external connections.
const csp=[
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev?" 'unsafe-eval'":""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${dev?" ws: wss:":""}`,
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");
const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers(){return [{source:"/:path*",headers:[
    {key:"Content-Security-Policy",value:csp},
    {key:"X-Content-Type-Options",value:"nosniff"},
    {key:"X-Frame-Options",value:"DENY"},
    {key:"Referrer-Policy",value:"no-referrer"},
    {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=(), payment=(), usb=()"},
  ]}];}
};
export default config;
