import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { getCurrentUser } from "@/lib/auth";
import { signOut } from "./actions/auth";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Call It | Beat The Odds",
  description: "Make calls about the near future. Get scored. See if you beat the crowd.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-black text-white">
        <header className="border-b border-white/10">
          <nav className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
            <Link href="/" className="mr-auto text-lg font-black tracking-tight">
              CALL IT <span className="text-[#F40000]">/</span> <span className="font-semibold text-white/70">Beat The Odds</span>
            </Link>
            <Link href="/" className="text-sm text-white/80 hover:text-white">Questions</Link>
            <Link href="/leaderboard" className="text-sm text-white/80 hover:text-white">Leaderboard</Link>
            {user ? (
              <>
                <Link href="/me" className="text-sm text-white/80 hover:text-white">My record</Link>
                <Link href="/q/new" className="bg-[#F40000] px-3 py-1 text-sm font-semibold">New question</Link>
                <form action={signOut}>
                  <button className="text-sm text-white/60 hover:text-white">Sign out ({user.display_name})</button>
                </form>
              </>
            ) : (
              <>
                <Link href="/signin" className="text-sm text-white/80 hover:text-white">Sign in</Link>
                <Link href="/signup" className="bg-[#F40000] px-3 py-1 text-sm font-semibold">Sign up</Link>
              </>
            )}
          </nav>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="border-t border-white/10 px-4 py-4 text-center text-xs text-white/40">
          Built for listeners of Beat The Odds: helping you understand the near future and the people pushing it forward.
        </footer>
      </body>
    </html>
  );
}
