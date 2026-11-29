import { auth } from "@/auth";
import connectDb from "@/lib/db";
import PartnerBank from "@/models/partnerBank.model";
import PartnerDocs from "@/models/partnerDocs.model";
import User from "@/models/user.model";
import { NextRequest } from "next/server";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session || !session.user?.email || session.user.role !== "admin") {
      return Response.json({ message: "Unauthorized" }, { status: 400 });
    }

    await connectDb();
    const partnerId = (await context.params).id;
    const partner = await User.findById(partnerId);
    if (!partnerId || partner.role !== "partner") {
      return Response.json(
        { message: "Partner not found" }, 
        { status: 400 }
        );
    }

    if(!partner || partner.role!=="partner") {
        return Response.json(
        { message: "Partner already approved." }, 
        { status: 400 }
        );
    }

    const partnerDocs = await PartnerDocs.findOne({owner:partner._id})
    const partnerBank = await PartnerBank.findOne({owner:partner._id})

    if(!partnerDocs || !partnerBank) {
        return Response.json(
        { message: "Partner did not completed the onboarding steps." }, 
        { status: 400 }
        );
    }

    if(partner.partnerStatus==="approved") {
      return Response.json(
        {message: "partner already approved."},
        {status:400}
      )
    }

    partner.partnerStatus="approved"
    partner.videoKycStatus="pending"
    partner.partnerOnboardingSteps=4
    partner.partnerOnBoardingStrps=4
    await partner.save()

    partner.partnerStatus="approved" 
    await partnerDocs.save()

    partnerBank.status="verified"
    await partnerBank.save()

    return Response.json(
        { message: "Partner approved successfully." }, 
        { status: 200 }
        );
  } catch (error) {
    return Response.json(
        { message: `Partner approved error ${error}` }, 
        { status: 500 }
        );
  }
}
