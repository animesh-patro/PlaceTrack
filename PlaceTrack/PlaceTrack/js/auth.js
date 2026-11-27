
/* ==========================================================================
   PlaceTrack — auth.js
   Backend-connected student registration, student login and admin login.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {

    /* ---------------- Student Registration ---------------- */

    const registerForm = document.getElementById("register-form");

    if (registerForm) {
        registerForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            let valid = true;

            const name = document.getElementById("reg-fullname");
            const email = document.getElementById("reg-email");
            const password = document.getElementById("reg-password");
            const confirmPassword = document.getElementById("reg-confirm");
            const college = document.getElementById("reg-college");
            const branch = document.getElementById("reg-branch");
            const cgpa = document.getElementById("reg-cgpa");
            const graduationYear = document.getElementById("reg-gradyear");

            const fields = [
                name, email, password, confirmPassword,
                college, branch, cgpa, graduationYear
            ];

            fields.forEach(field => ptClearError(field));

            if (name.value.trim().length < 2) {
                ptShowError(name, "Enter your full name.");
                valid = false;
            }

            if (!ptIsEmail(email.value.trim())) {
                ptShowError(email, "Enter a valid email address.");
                valid = false;
            }

            if (password.value.length < 6) {
                ptShowError(password, "Password must be at least 6 characters.");
                valid = false;
            }

            if (password.value !== confirmPassword.value) {
                ptShowError(confirmPassword, "Passwords do not match.");
                valid = false;
            }

            if (!college.value.trim()) {
                ptShowError(college, "Enter your college name.");
                valid = false;
            }

            if (!branch.value) {
                ptShowError(branch, "Select your branch.");
                valid = false;
            }

            const cgpaValue = Number(cgpa.value);

            if (
                cgpa.value.trim() === "" ||
                !Number.isFinite(cgpaValue) ||
                cgpaValue < 0 ||
                cgpaValue > 10
            ) {
                ptShowError(cgpa, "Enter a CGPA between 0 and 10.");
                valid = false;
            }

            const gradYearValue = Number(graduationYear.value);

            if (
                graduationYear.value.trim() === "" ||
                !Number.isInteger(gradYearValue) ||
                gradYearValue < 2024 ||
                gradYearValue > 2030
            ) {
                ptShowError(graduationYear, "Enter a valid graduation year.");
                valid = false;
            }

            if (!valid) return;

            const submitButton = registerForm.querySelector(
                'button[type="submit"]'
            );

            submitButton.disabled = true;
            submitButton.textContent = "Creating Account...";

            try {
                const response = await fetch(
                    "https://placetrack-backend-8v0l.onrender.com/api/auth/register",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            name: name.value.trim(),
                            email: email.value.trim(),
                            password: password.value,
                            college: college.value.trim(),
                            branch: branch.value,
                            cgpa: cgpaValue,
                            graduationYear: gradYearValue
                        })
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    ptToast(data.message || "Registration failed.", "error");
                    return;
                }

                ptToast(
                    "Account created successfully! Please log in.",
                    "success"
                );

                registerForm.reset();

                setTimeout(() => {
                    window.location.href = "login.html";
                }, 1200);

            } catch (error) {
                console.error("Student Registration Error:", error);

                ptToast(
                    "Cannot connect to server. Please try again.",
                    "error"
                );

            } finally {
                submitButton.disabled = false;
                submitButton.textContent = "Create Account";
            }
        });
    }


    /* ---------------- Student Login ---------------- */

    const loginForm = document.getElementById("login-form");

    if (loginForm) {
        loginForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            let valid = true;

            const email = document.getElementById("login-email");
            const password = document.getElementById("login-password");

            ptClearError(email);
            ptClearError(password);

            if (!ptIsEmail(email.value.trim())) {
                ptShowError(email, "Enter a valid email address.");
                valid = false;
            }

            if (password.value.length < 6) {
                ptShowError(password, "Password must be at least 6 characters.");
                valid = false;
            }

            if (!valid) return;

            const submitButton = loginForm.querySelector('button[type="submit"]');
            submitButton.disabled = true;

            try {
                const response = await fetch(
                    "https://placetrack-backend-8v0l.onrender.com/api/auth/login",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            email: email.value.trim(),
                            password: password.value
                        })
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    ptToast(data.message || "Login failed.", "error");
                    return;
                }

                if (!data.token || !data.student) {
                    ptToast("Invalid server response.", "error");
                    return;
                }

                sessionStorage.setItem("pt_token", data.token);
                sessionStorage.setItem("pt_user_name", data.student.name);
                sessionStorage.setItem("pt_user_email", data.student.email);
                sessionStorage.setItem("pt_user_role", data.student.role);

                ptToast("Login successful. Redirecting...", "success");

                setTimeout(() => {
                    window.location.href = "dashboard.html";
                }, 700);

            } catch (error) {
                console.error("Student Login Error:", error);
                ptToast("Cannot connect to server. Please try again.", "error");

            } finally {
                submitButton.disabled = false;
            }
        });
    }


    /* ---------------- Admin Login ---------------- */

    const adminForm = document.getElementById("admin-login-form");

    if (adminForm) {
        adminForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            let valid = true;

            const email = document.getElementById("admin-email");
            const password = document.getElementById("admin-password");

            ptClearError(email);
            ptClearError(password);

            if (!ptIsEmail(email.value.trim())) {
                ptShowError(email, "Enter a valid admin email address.");
                valid = false;
            }

            if (password.value.length < 6) {
                ptShowError(password, "Password must be at least 6 characters.");
                valid = false;
            }

            if (!valid) return;

            const submitButton = adminForm.querySelector('button[type="submit"]');
            submitButton.disabled = true;

            try {
                const response = await fetch(
                    "https://placetrack-backend-8v0l.onrender.com/api/admin/login",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            email: email.value.trim(),
                            password: password.value
                        })
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    ptToast(data.message || "Admin login failed.", "error");
                    return;
                }

                if (!data.token || !data.admin || data.admin.role !== "admin") {
                    ptToast("Invalid admin login response.", "error");
                    return;
                }

                sessionStorage.setItem("pt_token", data.token);
                sessionStorage.setItem("pt_user_name", data.admin.name);
                sessionStorage.setItem("pt_user_email", data.admin.email);
                sessionStorage.setItem("pt_user_role", "admin");
                sessionStorage.setItem("pt_admin", "true");

                ptToast("Admin login successful. Redirecting...", "success");

                setTimeout(() => {
                    window.location.href = "admin-dashboard.html";
                }, 700);

            } catch (error) {
                console.error("Admin Login Error:", error);
                ptToast("Cannot connect to server. Please try again.", "error");

            } finally {
                submitButton.disabled = false;
            }
        });
    }

});

/* =========================================================
   ADMIN REGISTRATION
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("admin-register-form");

    if (!form) return;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const name = document.getElementById("admin-reg-name").value.trim();
        const email = document.getElementById("admin-reg-email").value.trim();
        const password = document.getElementById("admin-reg-password").value;
        const confirmPassword = document.getElementById("admin-reg-confirm").value;

        const message = document.getElementById("admin-register-message");
        const button = form.querySelector('button[type="submit"]');

        message.textContent = "";
        message.style.color = "";

        if (name.length < 2) {
            message.textContent = "Please enter your full name.";
            return;
        }

        if (!ptIsEmail(email)) {
            message.textContent = "Please enter a valid email address.";
            return;
        }

        if (password.length < 6) {
            message.textContent = "Password must contain at least 6 characters.";
            return;
        }

        if (password !== confirmPassword) {
            message.textContent = "Passwords do not match.";
            return;
        }

        button.disabled = true;
        button.textContent = "Creating Account...";

        try {
            const response = await fetch(
                "https://placetrack-backend-8v0l.onrender.com/api/admin/register",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name,
                        email,
                        password
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Admin registration failed.");
            }

            message.style.color = "green";
            message.textContent =
                "Admin account created successfully! Redirecting to login...";

            form.reset();

            setTimeout(() => {
                window.location.href = "PlaceTrack/admin-login.html";
            }, 1500);

        } catch (error) {
            console.error("Admin Registration Error:", error);
            message.style.color = "red";
            message.textContent =
                error.message || "Unable to connect to server.";

        } finally {
            button.disabled = false;
            button.textContent = "Create Admin Account";
        }
    });
});

