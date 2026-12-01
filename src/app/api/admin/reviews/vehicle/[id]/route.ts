import connectDb from "@/lib/db";
import Vehicle from "@/models/vehicle.model";
import { NextApiRequest } from "next";

export async function GET(
    req:NextApiRequest,
    context: {params: Promise<{id:string}>}
) {
    try {
        await connectDb();
        const vehicleId = (await context.params).id;
        const vehicle = await Vehicle.findById(vehicleId).populate("owner");
        if (!vehicle) {
            return Response.json(
            { message: "Vehicle not found" }, 
            { status: 400 }
            );
        }

        return Response.json(
            vehicle, 
            { status: 200 }
            );
    } catch (error) {
        return Response.json(
            { message: `vehicle preview get error ${error}` }, 
            { status: 500 }
            );
        }
}
