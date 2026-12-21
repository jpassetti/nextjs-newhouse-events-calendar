import type { Metadata } from "next";
  import "../styles/legacy-event-card.css";
  import "../styles/globals.css";

export const metadata: Metadata = {
  title: "Newhouse Events 2025-26",
  description: "Upcoming events at the Newhouse School",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
