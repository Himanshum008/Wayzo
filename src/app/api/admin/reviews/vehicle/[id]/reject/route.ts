import connectDb from "@/lib/db";
import User from "@/models/user.model";
import Vehicle from "@/models/vehicle.model";
export async function POST(
    req: Request,
    context: {params: Promise<{id:string}>}
) {
    try {
        await connectDb();
        const {rejectionReason} = await req.json()
        const vehicleId = (await context.params).id;
        const vehicle = await Vehicle.findById(vehicleId);
        if (!vehicle) {
            return Response.json(
            { message: "Vehicle not found" }, 
            { status: 400 }
            );
        }

        vehicle.status="rejected"
        vehicle.rejectionReason=rejectionReason
        await vehicle.save()
         
        return Response.json(
            vehicle, 
            { status: 200 }
            );
    } catch (error) {
        return Response.json(
            { message: `vehicle rejected error ${error}` }, 
            { status: 500 }
            );
        }
}
