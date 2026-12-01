import connectDb from "@/lib/db";
import User from "@/models/user.model";
import Vehicle from "@/models/vehicle.model";
import { NextApiRequest } from "next";

export async function GET(
    req:NextApiRequest,
    context: {params: Promise<{id:string}>}
) {
    try {
        await connectDb();
        const vehicleId = (await context.params).id;
        const vehicle = await Vehicle.findById(vehicleId);
        if (!vehicle) {
            return Response.json(
            { message: "Vehicle not found" }, 
            { status: 400 }
            );
        }

        vehicle.status="approved"
        vehicle.rejectionReason=undefined
        await vehicle.save()

        const partner = await User.findById(vehicle.owner)
        if(!partner) {
            return Response.json(
            {message: "partner not found"}, 
            { status: 400 }
            );
        }
        partner.partnerOnboardingSteps=7
         partner.save()
         
        return Response.json(
            vehicle, 
            { status: 200 }
            );
    } catch (error) {
        return Response.json(
            { message: `vehicle approve error ${error}` }, 
            { status: 500 }
            );
        }
}
