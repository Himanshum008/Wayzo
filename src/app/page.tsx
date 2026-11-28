import { auth } from "@/auth";
import AdminDashboard from "@/components/AdminDashboard";
import Footer from "@/components/Footer";
import Nav from "@/components/Nav";
import PartnerDashboard from "@/components/PartnerDashboard";
import PublicHome from "@/components/PublicHome";
import connectDb from "@/lib/db";
import User from "@/models/user.model";
import { connection } from "next/server";


export const instant = false;

export default async function Home() {
  await connection();
  const session = await auth()
  await connectDb()
  const user = await User.findOne({email:session?.user?.email})

  return (
    <div className="w-full min-h-screen bg-white">
      {session?.user?.role == "partner" 
      ? <><PartnerDashboard /> <Nav/></>
      : (
        session?.user?.role == "admin" ? <AdminDashboard/> : 
      <><PublicHome/><Nav/></>
      )}
      <Footer/>       
    </div>
  );
}
