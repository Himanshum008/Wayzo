import { auth } from "@/auth";
import AdminDashboard from "@/components/AdminDashboard";
import Footer from "@/components/Footer";
import Nav from "@/components/Nav";
import PublicHome from "@/components/PublicHome";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import GeoUpdater from "@/components/GeoUpdater";
import User from "@/models/user.model";
import connectDb from "@/lib/db";

export const instant = false;

type HomeProps = {
  searchParams: Promise<{[key: string]: string | string[] | undefined}>
}

export default async function Home({searchParams}: HomeProps) {
  // await connection();
  await connectDb()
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
  const user = session?.user?.email
    ? await User.findOne({ email: session.user.email }).select("_id")
    : null

  return (
    <div className="w-full min-h-screen bg-white">
      {user?._id && <GeoUpdater userId={user._id.toString()} />}
      {session?.user?.role === "admin"
        ? <AdminDashboard />
        : <><PublicHome /><Nav /></>}
      <Footer/>       
    </div>
  );
}
