import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Zaika Restaurant — Order System",
  description: "Live restaurant ordering: customer menu, kitchen screen aur admin dashboard. Full-stack showcase by Hammad Ahmad.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
