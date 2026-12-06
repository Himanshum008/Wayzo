import { auth } from "@/auth";
import connectDb from "@/lib/db";
import User from "@/models/user.model";
import Vehicle from "@/models/vehicle.model";

export async function GET() {
    try {
        await connectDb();
        const session = await auth();

        if (!session?.user?.email || session.user.role !== "partner") {
            return Response.json({ message: "Unauthorized" }, { status: 401 });
        }

        const partner = await User.findOne({
            email: session.user.email,
            role: "partner",
        }).select("location");

        if (!partner) {
            return Response.json({ message: "Partner not found" }, { status: 404 });
        }

        const hasApprovedVehicle = await Vehicle.exists({
            owner: partner._id,
            status: "approved",
        });

        if (!hasApprovedVehicle) {
            return Response.json({ message: "Final review is not approved" }, { status: 403 });
        }

        const coordinates = partner.location?.coordinates;
        if (
            !coordinates ||
            coordinates.length < 2 ||
            !Number.isFinite(coordinates[0]) ||
            !Number.isFinite(coordinates[1])
        ) {
            return Response.json({ location: null });
        }

        const [longitude, latitude] = coordinates;
        return Response.json({ location: { latitude, longitude } });
    } catch (error) {
        console.error("Failed to get partner location", error);
        return Response.json({ message: "Failed to get partner location" }, { status: 500 });
    }
}
