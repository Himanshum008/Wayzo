import { auth } from "@/auth";
import Footer from "@/components/Footer";
import Nav from "@/components/Nav";
import PartnerDashboard from "@/components/PartnerDashboard";
import connectDb from "@/lib/db";
import Vehicle from "@/models/vehicle.model";
import User from "@/models/user.model";
import { redirect } from "next/navigation";

export default async function PartnerDashboardPage() {
  const session = await auth();
  if (!session?.user?.email || session.user.role !== "partner") {
    redirect("/");
  }

  await connectDb();
  const partner = await User.findOne({
    email: session.user.email,
    role: "partner",
  }).select("_id");
  const partnerId = partner?._id?.toString();

  if (!partnerId) {
    redirect("/");
  }

  return (
    <div className="w-full min-h-screen bg-white">
      <Nav />
      <PartnerDashboard partnerId={partnerId} />
      <Footer />
    </div>
  );
}
