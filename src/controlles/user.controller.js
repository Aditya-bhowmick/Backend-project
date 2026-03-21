import { asyncHadler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/ApiError.js"
import { User } from "../models/user.model.js"
import { uploadOnCloudinary } from "../utils/cloudnairy.js"
import { ApiResponse } from "../utils/ApiResponse.js"
import { request } from "express"
import jwt from  "jsonwebtoken"

const generateAccessAndRefreshTokens = async(userId) =>{
    try {
        const user = await User.findById(userId)
        const accessToken = user.generateAcessToken()
        const refreshtoken = user.generateRefreshToken()

        user.refreshtoken = refreshtoken
        await user.save({ValidateBeforeSave: false})

        return{accessToken,refreshtoken}
        
    } catch (error) {
        throw new ApiError (500,"something went wrong while generating refreshing and access token")
        
    }
}

const registerUsers = asyncHadler(async (req, res) => {

    console.log("FILES:", req.files)

    const { fullname, email, username, password } = req.body

    if (
        [fullname, email, username, password].some(
            (field) => field?.trim() === ""
        )
    ) {
        throw new ApiError(400, "All fields are required")
    }

    const existedUser = await User.findOne({
        $or: [{ username }, { email }]
    })

    if (existedUser) {
        throw new ApiError(409, "User with Email or Username already exists")
    }

    const avatarLocalPath = req.files?.avatar?.[0]?.path
    const coverImageLocalPath = req.files?.coverImage?.[0]?.path

    if (!avatarLocalPath) {
        throw new ApiError(400, "Avatar is required")
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath)

    let coverImage
    if (coverImageLocalPath) {
        coverImage = await uploadOnCloudinary(coverImageLocalPath)
    }

    if (!avatar) {
        throw new ApiError(400, "Avatar upload failed")
    }

    const user = await User.create({
        fullname,
        avatar: avatar.url,
        coverImage: coverImage?.url || "",
        email,
        password,
        username: username.toLowerCase()
    })

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken"
    )

    if (!createdUser) {
        throw new ApiError(500, "Something went wrong while registering user")
    }

    return res.status(201).json(
        new ApiResponse(200, createdUser, "User registered successfully")
    )

})

const loginUser = asyncHadler (async (req, res) =>{
    //req boby -> data
    //username or email
    //find the user 
    //password check
    //access and refresh token
    //send cookies

    const {email, username, password} = req.body

    if(!(username || !email)){
        throw new ApiError (400,"Username or email is required")
    }
    const user = await User.findOne({
        $or: [{username}, {email}]
    })
    if (!user) {
        throw new ApiError  (404, "user not exist")
    }
    const isPasswordValid = await user.isPasswordCorrect (password)

    if (!isPasswordValid) {
        throw new ApiError (401,"Invalid user credentials")
        
    }
    const {accessToken,refreshtoken}= await generateAccessAndRefreshTokens (user._id)

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

    const options = {
        httpOnly: true,
        secure: true
    }
    return res.status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken" , refreshtoken , options)
    .json(
        new ApiResponse( 200,
            {
                user:loggedInUser, accessToken,refreshtoken
            },
            "user logged in sucessfully"
            
        )
    )
})
const logOutUser = asyncHadler(async(req,res) =>{
   await User.findByIdAndUpdate(
    req.user._id,
    {
        $set:{
            refreshtoken: undefined
        }
    },
    {
        new: true
    },

   )
    const options = {
        httpOnly: true,
        secure: true
    }
    return res.status(200)
    .clearCookie("accessToken", options)
    .clearCookie("accessToken", options)
    .json(new ApiResponse (200 , {}, "user logout"))
})

const refreshAccessToken = asyncHadler (async (req,res,)=>{
    req.cookies.refreshtoken || req.body.refreshtoken

    if(incomingRefreshToken){
        throw new ApiError (401, "Unautorized refresh")
    }
    try {
        const decodedToken = jwt.verify(
            incomingRefreshToken,process.env.REFRESH_TOKEN_SECRET
        )
    
        const user = await User.findById(decodedToken?._id)
        if (!user) {
            throw new ApiError (401, "Invalid refresh token")   
        }
    
        if(incomingRefreshToken !== user?.refreshtoken){
            throw new ApiError(401,"refresh token is expired or used")
        }
    
        const options = {
            httpOnly: true,
            secure: true
        }
    
        await generateAccessAndRefreshTokens (user._id)
    
        return res.status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken",newRefreshToken,options)
        .json(
            new ApiResponse(
                200,
                {accessToken,refreshAccessToken:newRefreshToken },"Access token refreshd"
            )
        )
    } catch (error) {
        throw new ApiError(401,error?.message ||"Invalid refresh token");
        
    }
})
export { registerUsers , loginUser, logOutUser, refreshAccessToken}