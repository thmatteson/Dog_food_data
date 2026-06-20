import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "VetChow — Dog Food Nutrition Reference",
  description:
    "A veterinary reference for dog food nutritional data: guaranteed analysis, dry-matter basis, medically relevant nutrients, sources, and recommendations.",
};

function SiteHeader() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-teal-700 text-sm font-bold text-white">
            Vc
          </span>
          <span className="text-lg font-semibold tracking-tight text-slate-900">
            VetChow
          </span>
          <span className="hidden text-sm text-slate-500 sm:inline">
            Dog Food Nutrition Reference
          </span>
        </Link>
        <nav className="flex items-center gap-4 text-sm font-medium">
          <Link href="/" className="text-slate-700 hover:text-teal-700">
            Browse
          </Link>
          <Link href="/recommend" className="text-slate-700 hover:text-teal-700">
            Recommend
          </Link>
        </nav>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-6 text-xs text-slate-500">
        <p>
          VetChow is a clinical decision-support reference for veterinary teams.
          Nutritional values are compiled from manufacturer-published data and
          should be re-verified against current labels before clinical use. Not a
          substitute for professional veterinary judgement.
        </p>
      </div>
    </footer>
  );
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
