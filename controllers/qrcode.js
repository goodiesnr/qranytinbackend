const QRcodeModel = require("../models/qrcode.js");
const User = require("../models/user.js");
const sanitize = require("../utils/sanitize.js");
const QRCode = require('qrcode');
const { buildWifiPayload } = require("../utils/wifiqr.js");

const CreateQRcode = async (req, res) => {
    try {
        if (!req.user || !req.user.userId) {
            return res.status(401).json({ message: "Not authenticated" });
        }

        const newQRcode = new QRcodeModel({
            name: sanitize(req.body.name),
            type: req.body.type,
            redirectURL: req.body.redirectURL,
            user: req.user.userId,
            fgColor: req.body.fgColor || "#000000",
            bgColor: req.body.bgColor || "#ffffff",
        });

        let qrContent;

        if (req.body.type === "wifi") {
            newQRcode.wifiSSID = sanitize(req.body.ssid);
            newQRcode.wifiPassword = req.body.password || "";
            newQRcode.wifiEncryption = req.body.encryption || "WPA";
            newQRcode.wifiHidden = !!req.body.hidden;

            qrContent = buildWifiPayload({
                ssid: newQRcode.wifiSSID,
                password: newQRcode.wifiPassword,
                encryption: newQRcode.wifiEncryption,
                hidden: newQRcode.wifiHidden,
            });
        } else {
            const backendScanURL = `https://qranytinbackend.onrender.com/api/qrcodes/${newQRcode._id}`;
            newQRcode.scanUrl = backendScanURL;
            qrContent = backendScanURL;
        }

        const generatedImageString = await QRCode.toDataURL(qrContent, {
            color: {
                dark: newQRcode.fgColor,
                light: newQRcode.bgColor
            }
        });

        newQRcode.qrImage = generatedImageString;

        await newQRcode.save();

        res.status(201).json({
            message: "QR code created successfully",
            qrCode: newQRcode
        });
    } catch (error) {
        return res.status(500).json({ message: "Server error", error: error.message });
    }
};

const HandleScanAndRedirect = async (req, res) => {
    const { qrcodeId } = req.params;

    try {
        const qrcode = await QRcodeModel.findById(qrcodeId).select('redirectURL').lean()

        if (!qrcode) {
            return res.redirect("https://appsdomainname/qrcode/deleted");
        }

        return res.redirect(302, qrcode.redirectURL);
    } catch (err) {
        return res.status(500).json({ message: "Server error", error: err.message });
    }
}

const GetLoggedInUsersAllQRcodes = async (req, res) => {
    try {
        const loggedInUserId = req.user.userId;

        const usersAllQRcodes = await QRcodeModel.find({
            user: loggedInUserId,
        }).sort({ updatedAt: -1 });

        if (!usersAllQRcodes || usersAllQRcodes.length === 0) {
            return res.status(400).json("No QR Code Found");
        }

        res.status(200).json(usersAllQRcodes);
    } catch (err) {
        return res.status(500).json({ message: "Server error", error: err.message });
    }
};

const GetQRcodeById = async (req, res) => {
    const { qrcodeId } = req.params;
    try {
        if (!req.user || !req.user.userId) {
            return res.status(401).json({ message: "User not authenticated" });
        }

        const qrcode = await QRcodeModel.findById(qrcodeId);

        if (!qrcode) {
            return res.status(404).json({ message: "QR Code not found" });
        }

        const ownerId = qrcode.user ? qrcode.user.toString() : null;
        const currentUserId = req.user.userId;

        if (ownerId !== currentUserId && req.user.role !== "admin") {
            return res
                .status(403)
                .json({ message: "Not authorized to get this QR code" });
        }

        res.status(200).json({ qrcode });
    } catch (err) {
        return res.status(500).json({ message: "Server error", error: err.message });
    }
};

const DeleteQRcode = async (req, res) => {
    const { qrcodeId } = req.params;
    try {
        const qrcode = await QRcodeModel.findById(qrcodeId);

        if (!qrcode) {
            return res.status(404).json({ message: "QR Code not found" });
        }

        const ownerId = qrcode.user ? qrcode.user.toString() : null;
        const currentUserId = req.user.userId;

        if (ownerId !== currentUserId && req.user.role !== "admin") {
            return res
                .status(403)
                .json({ message: "Not authorized to delete this QR Code" });
        }

        const qrcodeToDelete =
            await QRcodeModel.findByIdAndDelete(qrcodeId);

        if (!qrcodeToDelete) {
            return res.status(404).json({ message: "Cannot delete QR Code" });
        }

        res.status(200).json({ message: "QR Code Deleted Successfully!" });
    } catch (err) {
        return res.status(500).json({ message: "Server error", error: err.message });
    }
};

const UpdateQRcode = async (req, res) => {
    const { qrcodeId } = req.params;

    try {
        const qrcode = await QRcodeModel.findById(qrcodeId);

        if (!qrcode) {
            return res.status(404).json({ message: "QR Code not found" });
        }

        const ownerId = qrcode.user ? qrcode.user.toString() : null;
        const currentUserId = req.user.userId;

        if (ownerId !== currentUserId && req.user.role !== "admin") {
            return res
                .status(403)
                .json({ message: "Not authorized to update this QR Code" });
        }

        const name = req.body.name ? sanitize(req.body.name) : qrcode.name;
        const fgColor = req.body.fgColor || qrcode.fgColor;
        const bgColor = req.body.bgColor || qrcode.bgColor;

        if (!name) {
            return res.status(400).json({ message: "Name cannot be empty" });
        }

        const updateFields = { name, fgColor, bgColor };
        let qrContent;

        if (qrcode.type === "wifi") {
            const wifiSSID = req.body.ssid !== undefined ? sanitize(req.body.ssid) : qrcode.wifiSSID;
            const wifiPassword = req.body.password !== undefined ? req.body.password : qrcode.wifiPassword;
            const wifiEncryption = req.body.encryption || qrcode.wifiEncryption;
            const wifiHidden = req.body.hidden !== undefined ? !!req.body.hidden : qrcode.wifiHidden;

            if (!wifiSSID) {
                return res.status(400).json({ message: "SSID cannot be empty" });
            }

            updateFields.wifiSSID = wifiSSID;
            updateFields.wifiPassword = wifiPassword;
            updateFields.wifiEncryption = wifiEncryption;
            updateFields.wifiHidden = wifiHidden;

            qrContent = buildWifiPayload({
                ssid: wifiSSID,
                password: wifiPassword,
                encryption: wifiEncryption,
                hidden: wifiHidden,
            });
        } else {
            const redirectURL = req.body.redirectURL || qrcode.redirectURL;

            if (!redirectURL) {
                return res.status(400).json({ message: "Redirect URL cannot be empty" });
            }

            updateFields.redirectURL = redirectURL;
            qrContent = qrcode.scanUrl;
        }

        if (req.body.fgColor || req.body.bgColor || req.body.ssid !== undefined || req.body.password !== undefined || req.body.encryption || req.body.hidden !== undefined) {
            updateFields.qrImage = await QRCode.toDataURL(qrContent, {
                color: {
                    dark: fgColor,
                    light: bgColor,
                },
            });
        }

        const updatedQRcode = await QRcodeModel.findByIdAndUpdate(
            qrcodeId,
            updateFields,
            { new: true, runValidators: true }
        );

        if (!updatedQRcode) {
            return res.status(404).json({ message: "Could not update QR Code" });
        }

        res.status(200).json({
            message: "QR Code updated successfully",
            qrCode: updatedQRcode,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
};

module.exports = { CreateQRcode, HandleScanAndRedirect, GetLoggedInUsersAllQRcodes, GetQRcodeById, DeleteQRcode, UpdateQRcode };