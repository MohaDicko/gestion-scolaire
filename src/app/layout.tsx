import "./globals.css";
import { ToastProvider } from "@/components/Toast";
import { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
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
    <html lang="fr" className={`${inter.variable} ${jakarta.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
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
