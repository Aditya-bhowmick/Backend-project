import { Router } from "express"
import { loginUser, refreshAccessToken } from "../controlles/user.controller.js"
import { logOutUser, registerUsers } from "../controlles/user.controller.js"
import { upload } from "../middlewares/multer.middleware.js"
import { verifyJWT } from "../middlewares/auth.middleware.js"
const router = Router()

router.route("/register").post(
    upload.fields([
        { 
            name: "avatar", 
            maxCount: 1 
        },
        {   name: "coverImage", 
            maxCount: 1 
        }
    ]),
    registerUsers
)

router.route("/login").post(loginUser)

router.route("/logout").post(verifyJWT,logOutUser)
router.route("/refresh-token").post(refreshAccessToken)
router.route("/change-password").post(verifyJWT,changeCurrentPassword)

export default router