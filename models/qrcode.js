const mongoose = require("mongoose");
const crypto = require("crypto");

const qrCodeSchema = new mongoose.Schema({
    _id: {
        type: String,
        default: () => crypto.randomUUID(),
    },
    name: {
        type: String,
        required: true
    },
    type: {
        type: String,
        required: true,
        enum: ["url", "file", "wifi"]
    },
    redirectURL: {
        type: String
    },
    user: {
        type: mongoose.Schema.Types.String,
        ref: "User",
        required: true,
    },
    qrImage: { type: String },
    scanUrl: { type: String },
    fgColor: { type: String, default: "#000000" },
    bgColor: { type: String, default: "#ffffff" },
    scanCount: { type: Number, default: 0 },

    wifiSSID: { type: String },
    wifiPassword: { type: String },
    wifiEncryption: { type: String, enum: ["WPA", "WEP", "nopass"], default: "WPA" },
    wifiHidden: { type: Boolean, default: false },

    createdAt: {
        type: Date,
        default: Date.now,
    }
});

const QRcodeModel = mongoose.model("QRcodeModel", qrCodeSchema);
module.exports = QRcodeModel;
