import mongoose from "mongoose";
 

export interface IPartnerDocs {
    owner: mongoose.Types.ObjectId
    aadharUrl: string,
    rcUrl:string,
    licenseUrl:string,
    status:"approved" | "pending" | "rejected"
    rejectionReason?:string,
    createdAt:Date,
    updatedAt:Date
}

const PartnerDocsSchema = new mongoose.Schema<IPartnerDocs>({

    owner: {
        type:mongoose.Types.ObjectId,
        ref:"User"
    },
    aadharUrl: {
        type: String
    },
    rcUrl: {
        type:String
    },
    licenseUrl: {
        type:String
    },
    status: {
        type:String,
        enum: ["approved", "rejected", "pending"],
        default:"pending"
    },
    rejectionReason: {
        type:String
    }
},{timestamps:true})

const PartnerDocs = mongoose.models.PartnerDocs || mongoose.model("PartnerDocs", PartnerDocsSchema)
export default PartnerDocs