import mongoose from "mongoose";
import {comment} from "../models/comment.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"
import { video } from "../models/video.model.js";


const getVideoComments = asyncHandler (async (req , res )=>{
    const {videoId} = req.params
    if(!mongoose.Types.ObjectId.isValid(videoId)){
        throw new ApiError (400, "Invalid video Id")
    }
    const {page = 1, limit = 10} = req.query

    const comments = await comment.find({ video: videoId })
        .populate("owner", "username avatar")
        .sort({ createdAt: -1 })

    const totalComments = await comment.countDocument({video : videoId})

    return res.status(200)
    .json ( new ApiResponse (200,{comment , totalComments},"Fetched Total comment"))


})

const addComment = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    const { content } = req.body;

    if (!mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(400, "Invalid video Id")
    }

    if (!content || content.trim() === "") {
        throw new ApiError(400, "Comment content is required");
    }

    const VideoExist = await video.findById(videoId);
    if (!VideoExist) {
        throw new ApiError(404, "Video not Found")
    }

    const newComment = await Comment.create({
        content,
        video: videoId
    })

    return res
        .status(201)
        .json(new ApiResponse(201, newComment, "Comment added successfully"));
})

const updateComment = asyncHandler (async (req , res )=>{
    const {commentId} = req.param
    const {content} = req.body

    if(!mongoose.Types.ObjectId.isValid(commentId)){
        throw new ApiError(400, "Comment Id is not find");  
    }

    if(content || content.trim() === " "){
        throw new ApiError (400, " comment content is required")
    }

    const existingComment = await Comment.findById(commentId);

    if(!existingComment){
        throw new Error(404,"comment not found");
    }

    existingComment.content = content;
    await existingComment.save()

    return res.status(200)
    .json(new ApiResponse (200,existingComment,"comment updated sucessfully"))
})

const deleteComment = asyncHandler (async (req , res )=>{
    const {commentId} = req.param

    if(!mongoose.Types.ObjectId.isValid(commentId)){
        throw new ApiError(400,"comment is not found")   
    }
    if (!existingComment) {
        throw new ApiError(404, "Comment not found");
    }

    await Comment.findByIdAndDelete(commentId);

    return res.status(200).json(
        new ApiResponse(200, {}, "Comment deleted successfully")
    );
   

    
})
export{
    getVideoComments,
    addComment,
    updateComment,
    deleteComment
}