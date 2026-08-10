require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

const PORT = 3000;
const mongodb_url = process.env.MONGO_URI;

const allowedOrigins = [
    "http://localhost:5173",
    "https://qranytin.vercel.app",
    "http://localhost:8081",
];

app.use(express.json());
app.use(
    cors({
        origin: function (origin, callback) {
            if (!origin || allowedOrigins.includes(origin)) {
                callback(null, true);
            } else {
                callback(null, false);
            }
        },
        credentials: true,
    })
);


const userRoutes = require("./routes/user.js");
const qrcodeRoutes = require("./routes/qrcode.js");


app.use("/api/users", userRoutes);
app.use("/api/qrcodes", qrcodeRoutes)

mongoose
    //.connect(mongodb_url)
    .connect(mongodb_url)
    .then(() => {
        console.log("Connected to MongoDB Atlas");

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch((err) => {
        console.error("MongoDB connection error:", err.message);
    });