const express = require("express");
const router = express.Router();

const {
    CreateQRcode,
    HandleScanAndRedirect,
    GetLoggedInUsersAllQRcodes,
    GetQRcodeById,
    UpdateQRcode,
    DeleteQRcode,
} = require("../controllers/qrcode.js");
const auth = require("../middlewares/auth.js");

router.post("/", auth, CreateQRcode);
router.get("/loggedinusersallqrcodes", auth, GetLoggedInUsersAllQRcodes);

router.get("/:qrcodeId", HandleScanAndRedirect);

router.get("/details/:qrcodeId", auth, GetQRcodeById);
router.put("/:qrcodeId", auth, UpdateQRcode);
router.delete("/:qrcodeId", auth, DeleteQRcode);

module.exports = router;