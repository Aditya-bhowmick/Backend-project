import mongoose,{Schema} from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";
import { video } from "./video.model";

const commentSchema = new Schema(
    {
        content:{
            type: String,
            require: true
        },
        video:{
            type: Schema.Types.ObjectId,
            ref:"Users"
        }
    },
    {
        timestamps: true
    }

)

commentSchema.plugin(mongooseAggregatePaginate)
export const Comment = mongoose.model("Comment",commentSchema)