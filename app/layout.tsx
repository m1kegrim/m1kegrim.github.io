import type { Metadata } from 'next';
import { DM_Sans, Caveat } from 'next/font/google';
import './globals.css';
const body = DM_Sans({ variable: '--font-body', subsets: ['latin'] });
const hand = Caveat({ variable: '--font-hand', subsets: ['latin'] });
export const metadata: Metadata = { title: 'Michael Grimalovsky | Engineering & Curiosity', description: 'Explore Michael Grimalovsky’s projects in aerospace, robotics, and engineering: from Titan airships to firefighting drones.' };
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) { return <html lang="en"><body className={`${body.variable} ${hand.variable}`}>{children}</body></html>; }
