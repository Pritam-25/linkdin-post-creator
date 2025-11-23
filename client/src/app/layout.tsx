import './globals.css'
import type { ReactNode } from "react";

export const metadata = {
  title: "LinkedGen",
  description: "AI LinkedIn Post Generator"
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">
        <header className="w-full border-b bg-white/60">
          <div className="mx-auto max-w-4xl px-6 py-4 flex items-center gap-4">
            {/* using your uploaded image path as logo */}
            <h1 className="text-lg font-semibold">LinkedGen</h1>
          </div>
        </header>
        <main className="mx-auto max-w-4xl px-6 py-10">{children}</main>
      </body>
    </html>
  )
}
