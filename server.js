const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = 3000;
const ADMIN_KEY = "CHAT-ADMIN-2026";

app.use(express.static(path.join(__dirname, "public"), {
    index: false
}));

// HOME PAGE - unang bubukas
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "home.html"));
});

// Existing messages and users
let messages = [];
let users = new Map();

io.on("connection", (socket) => {
    console.log("Connected:", socket.id);

    socket.on("join-chat", (username) => {
        username = String(username || "").trim().slice(0, 30);

        if (!username) return;

        socket.username = username;
        users.set(socket.id, username);

        socket.emit("chat-history", messages);

        io.emit("users-update", Array.from(users.values()));

        console.log("USER JOINED:", username);
    });

    socket.on("admin-login", (key) => {
        if (key === ADMIN_KEY) {
            socket.isAdmin = true;

            socket.emit("admin-success", {
                messages: messages,
                users: Array.from(users.values())
            });

            console.log("ADMIN CONNECTED");
        } else {
            socket.emit("admin-error", "Invalid admin key");
        }
    });

    socket.on("send-message", (message) => {
        if (!socket.username) return;
        if (typeof message !== "string") return;

        message = message.trim().slice(0, 1000);
        if (!message) return;

        const data = {
            username: socket.username,
            message: message,
            time: new Date().toLocaleString()
        };

        messages.push(data);

        if (messages.length > 200) {
            messages.shift();
        }

        console.log("\n========== NEW MESSAGE ==========");
        console.log("Username:", data.username);
        console.log("Message:", data.message);
        console.log("Time:", data.time);
        console.log("=================================");

        io.emit("new-message", data);
        io.emit("admin-new-message", data);
    });

    socket.on("disconnect", () => {
        if (users.has(socket.id)) {
            console.log("USER LEFT:", users.get(socket.id));
            users.delete(socket.id);

            io.emit("users-update", Array.from(users.values()));
        }
    });
});

server.listen(PORT, "0.0.0.0", () => {
    console.log("==============================");
    console.log("     LOCAL CHAT SERVER");
    console.log("==============================");
    console.log("Server running on port:", PORT);
});