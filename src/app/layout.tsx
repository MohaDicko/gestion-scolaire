import "./globals.css";
import { ToastProvider } from "@/components/Toast";
import { Metadata, Viewport } from "next";
import localFont from "next/font/local";

const manrope = localFont({
  src: [
    { path: "./fonts/manrope-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/manrope-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/manrope-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/manrope-700.woff2", weight: "700", style: "normal" },
    { path: "./fonts/manrope-800.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-manrope",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: [
    { path: "./fonts/jetbrains-mono-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/jetbrains-mono-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/jetbrains-mono-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/jetbrains-mono-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-mono",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#047857",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: "CFP-PAS Gao • Portail Numérique Officiel",
  description: "Portail officiel de gestion académique, pédagogique, financière et administrative du Centre de Formation Professionnelle pour la Promotion de l'Agriculture au Sahel (CFP-PAS) de Gao (Mali).",
  keywords: ["CFP-PAS", "Gao", "Agro-Pastorale", "Agriculture au Sahel", "Élevage", "APC", "Mali"],
  authors: [{ name: "Direction Générale CFP-PAS Gao" }],
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "CFP-PAS Gao",
  },
  icons: {
    icon: "/logos/cfppas_logo.png",
    apple: "/logos/cfppas_logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${manrope.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (localStorage.getItem('theme') === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
                if ('serviceWorker' in navigator && (location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
                  navigator.serviceWorker.getRegistrations().then(function(regs) {
                    if (regs.length > 0) {
                      Promise.all(regs.map(function(r) { return r.unregister(); })).then(function() {
                        if ('caches' in window) {
                          caches.keys().then(function(names) {
                            return Promise.all(names.map(function(n) { return caches.delete(n); }));
                          }).then(function() {
                            if (!sessionStorage.getItem('sw_cleared_once')) {
                              sessionStorage.setItem('sw_cleared_once', '1');
                              location.reload();
                            }
                          });
                        }
                      });
                    }
                  });
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="antialiased font-sans text-[#051638] bg-[#F4F7FB] dark:bg-[#070F1E] dark:text-[#F1F5F9] selection:bg-emerald-600 selection:text-white" suppressHydrationWarning>
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
