require("dotenv").config();

const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
const Student = require("./models/user");
const auth = require("./middleware/auth");
const axios = require("axios");
const rateLimit = require("express-rate-limit");
const session = require("express-session");
const passport = require("./config/passport");
const morgan = require("morgan");
const cron = require("node-cron");
const NodeCache = require("node-cache");

const app = express();
const PORT = process.env.PORT || 3000;
const cache = new NodeCache({ stdTTL: 60 });

mongoose.connect(process.env.MONGO_URL)
    .then(() => {
        console.log("MongoDB Connected Successfully");
    })
    .catch((err) => {
        console.log("MongoDB Connection Failed:");
        console.log(err.message);
    });


app.use(
    session({
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false
    })
);
app.use(morgan("dev"));
app.use(passport.initialize());
app.use(passport.session());
app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));



cron.schedule("*/10 * * * * *", () => {
    console.log("Background Task Running...");
});




app.get("/", (req, res) => {
    res.render("signup");
});

app.get("/login", (req, res) => {
    res.render("login");
});


app.get("/Signup", (req, res) => {
    res.render("signup");
});


app.get("/dashboard",(req,res)=>{
    console.log("Dashboard route hit");
    res.render("index");
});

// google Auth
app.get("/auth/google",passport.authenticate("google", {
        scope: ["profile", "email"]
    })
);


app.get("/auth/google/callback", passport.authenticate("google", {
        failureRedirect: "/login"
    }),(req, res) => {
        try {
            console.log("Google User:", req.user);
            const token = jwt.sign(
                {
                    id: req.user.id,
                    email: req.user.emails[0].value,
                    name: req.user.displayName
                },
                process.env.JWT_SECRET,
                { expiresIn: "1h"}
            );
            res.redirect(`/dashboard?token=${token}`);
        } catch(error) {
            console.log("JWT ERROR:", error);
            res.status(500).json({
                success:false,
                message:error.message
            });
        }
    }
);

app.get("/logout", (req, res) => {
    req.logout(function (err) {
        if (err) {
            return next(err);
        }

        req.session.destroy(() => {
            res.redirect("/login");
        });
    });
});

// Auth APis
app.post("/api/signup", async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;
        const existingUser = await Student.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: "User already exists"
            });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new Student({
            name,
            email,
            phone,
            password: hashedPassword
        });
        await user.save();
        return res.status(201).json({
            success: true,
            message: "Signup Successfully"
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }

});


app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await Student.findOne({ email });
        if (!user) {
            return res.status(400).json({
                success: false,
                message: "User not found"
            });
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({
                success: false,
                message: "Invalid Password"
            });
        }
        const token = jwt.sign(
            {
                id: user._id,
                email: user.email
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h"
            }
        );
        res.status(200).json({
            success: true,
            message: "Login Successful",
            token

        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Student APIs
app.get("/api/students", auth, async (req, res) => {
    const students = await Student.find();
    res.status(200).json(students);

});

app.post("/api/students", auth, async (req, res) => {
    const student = new Student(req.body);
    await student.save();
    res.status(201).json({
        success: true,
        message: "Student Added Successfully",
        student
    });

});

app.put("/api/students/:id", auth, async (req, res) => {
    try {
        const updatedStudent = await Student.findByIdAndUpdate(
            req.params.id,
            req.body,
            { returnDocument: "after" }
        );
        if (!updatedStudent) {
            return res.status(404).json({
                success: false,
                message: "Student Not Found"
            });
        }
        res.json({
            success: true,
            message: "Student Updated Successfully",
            student: updatedStudent
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

app.delete("/api/students/:id", auth, async (req, res) => {

    try {

        await Student.findByIdAndDelete(req.params.id);

        res.json({
            success: true,
            message: "Student Deleted Successfully"
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message
        });

    }

});

// Othere APIs
app.get("/api/random-user", async (req, res) => {
    try {
        const cachedUser = cache.get("randomUser");
        if (cachedUser) {
            return res.json({
                source: "Cache",
                data: cachedUser
            });
        }
        const response = await axios.get("https://randomuser.me/api/");
        cache.set("randomUser", response.data);
        res.json({
            source: "API",
            data: response.data
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

app.use((err, req, res, next) => {
    console.error(err);

    res.status(500).json({
        success: false,
        message: "Internal Server Error"
    });
});

app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({
        success: false,
        message: "Internal Server Error"
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});