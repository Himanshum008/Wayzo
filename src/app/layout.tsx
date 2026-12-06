import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Provider from "@/lib/Provider";
import ReduxProvider from "@/lib/ReduxProvider";
import InitUser from "@/InitUser";
import "leaflet/dist/leaflet.css"


const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Multi Partner Vehicle Booking Platform",
  description: 
  "Wayzo is a vehicle booking platform that connects customers with multiple vehicle service providers. Users can search, compare, and book vehicles, while partners can manage their vehicles and bookings. It offers secure authentication, online payments, real-time tracking, and easy booking management."
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Provider>
          <ReduxProvider>
            <InitUser/>
            {children}
          </ReduxProvider>
        </Provider>
      </body>
    </html>
  );
}
