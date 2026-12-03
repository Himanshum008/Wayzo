import { auth } from "@/auth";
import AdminDashboard from "@/components/AdminDashboard";
import Footer from "@/components/Footer";
import Nav from "@/components/Nav";
import PublicHome from "@/components/PublicHome";
import { connection } from "next/server";
import { redirect } from "next/navigation";

export const instant = false;

type HomeProps = {
  searchParams: Promise<{[key: string]: string | string[] | undefined}>
}

export default async function Home({searchParams}: HomeProps) {
  await connection();
  const session = await auth()
  const params = await searchParams

  if(session?.user?.role === "partner") {
    redirect("/partner/dashboard")
  }

  if(session?.user && params.bookIntent === "1") {
    redirect("/book")
  }

  if(session?.user && params.partnerIntent === "1") {
    redirect("/partner/onboarding/vehicle")
  }

  return (
    <div className="w-full min-h-screen bg-white">
      {session?.user?.role === "admin"
        ? <AdminDashboard />
        : <><PublicHome /><Nav /></>}
      <Footer/>       
    </div>
  );
}
