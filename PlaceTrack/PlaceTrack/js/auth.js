
/* ==========================================================================
   PlaceTrack — auth.js
   Backend-connected student and admin authentication.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {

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
                    ptToast(data.message || "Login failed.", "error");
                    return;
                }

                if (!data.token || !data.student) {
                    ptToast("Invalid server response.", "error");
                    return;
                }

                // Store student authentication details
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

                // Store admin authentication details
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
