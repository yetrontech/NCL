import type { Metadata } from "next";
import "./globals.css";
import { GOOGLE_TAG_MANAGER_ID } from "@/lib/google-ads";
import { GROUNDTRUTH_GTID } from "@/lib/groundtruth";
import { META_PIXEL_ID } from "@/lib/meta-pixel";
import GroundTruthPixel from "@/components/GroundTruthPixel";
import MetaPixel from "@/components/MetaPixel";
import { loadSiteContent } from "@/lib/site-content-server";
import { SITE_ORIGIN } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  const content = await loadSiteContent();
  const title =
    content["seo.title"] || "New Creation Living — Structured Housing on Fixed Income";
  const description =
    content["seo.description"] ||
    "New Creation Living provides all-inclusive homes for independent adults on fixed incomes. We also help individuals access and obtain government benefits and resources they may qualify for. Our goal is to provide safe, supportive housing and help individuals build greater stability and independence.";

  return {
    metadataBase: new URL(SITE_ORIGIN),
    title,
    description,
    openGraph: {
      type: "website",
      siteName: "New Creation Living",
      title,
      description,
      images: [
        {
          url: "/og.jpg",
          width: 1200,
          height: 630,
          alt: "New Creation Living — From Benefits to Belonging",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og.jpg"],
    },
    icons: {
      icon: [{ url: "/favicon.png", type: "image/png" }],
      apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        {/* Google Tag Manager must be server-rendered so Tag Assistant sees it on first paint. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','${GOOGLE_TAG_MANAGER_ID}');
            `,
          }}
        />
        {/* Meta Pixel base code, server-rendered so Pixel Helper sees it on first paint. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window,document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init','${META_PIXEL_ID}');
              fbq('track','PageView');
            `,
          }}
        />
        {/* GroundTruth pixel, server-rendered so geofence ad visits count on first paint. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.GTPX_DEBUG = false;
              (function(g, r, o, u, n, d, t) {
                g[n] = g[n] || function() {
                  (g[n].q = g[n].q || []).push(arguments);
                };
                g[n].l = 1 * new Date();
                t = r.createElement(o); t.async = 1; t.src = u;
                r.getElementsByTagName('head')[0].appendChild(t);
              })(window, document, 'script', 'https://analytics.groundtruth-data.com/pixel.v2.js', 'gtpx');
              gtpx('init', { gtid: '${GROUNDTRUTH_GTID}' });
              gtpx('pageview');
            `,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GOOGLE_TAG_MANAGER_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
            title="Google Tag Manager"
          />
        </noscript>
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
            alt=""
          />
        </noscript>
        <MetaPixel />
        <GroundTruthPixel />
        {children}
      </body>
    </html>
  );
}
