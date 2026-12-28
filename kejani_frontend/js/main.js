
// ========================================
// KEJANI AUTHENTICATION INTERACTIONS
// ========================================


// 1. SHOW / HIDE PASSWORD

document.querySelectorAll(".password-toggle").forEach(button => {

    button.addEventListener("click", () => {

        const inputId = button.dataset.toggle;
        const passwordInput = document.getElementById(inputId);

        if (passwordInput.type === "password") {
            passwordInput.type = "text";
            button.textContent = "Hide";
        } else {
            passwordInput.type = "password";
            button.textContent = "Show";
        }

    });

});


// 2. UNIVERSITY EMAIL VALIDATION

function isUniversityEmail(email) {

    return /^[a-zA-Z0-9._%+-]+@students\.ku\.ac\.ke$/i.test(email);

}


// 3. REGISTRATION FORM

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", event => {

        event.preventDefault();

        const name = document.getElementById("fullName").value.trim();
        const email = document.getElementById("registerEmail").value.trim();
        const password = document.getElementById("registerPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;
        const terms = document.getElementById("termsAccepted").checked;

        const errors = {
            name: document.getElementById("nameError"),
            email: document.getElementById("emailError"),
            password: document.getElementById("passwordError"),
            confirm: document.getElementById("confirmError"),
            terms: document.getElementById("termsError")
        };

        Object.values(errors).forEach(error => error.textContent = "");

        let valid = true;

        if (name.length < 2) {
            errors.name.textContent = "Please enter your full name.";
            valid = false;
        }

        if (!isUniversityEmail(email)) {
            errors.email.textContent =
                "Please use a valid KU student email address.";
            valid = false;
        }

        if (password.length < 8) {
            errors.password.textContent =
                "Your password must contain at least 8 characters.";
            valid = false;
        }

        if (password !== confirmPassword) {
            errors.confirm.textContent =
                "Your passwords do not match.";
            valid = false;
        }

        if (!terms) {
            errors.terms.textContent =
                "Please accept the Terms of Service and Privacy Policy.";
            valid = false;
        }

        if (valid) {

            // Temporary frontend demonstration.
            // We will replace this with the Django registration API.

            sessionStorage.setItem("kejaniVerificationEmail", email);

            alert("Your details are valid! Next, we will verify your email.");

            window.location.href = "verify-email.html";

        }

    });

}


// 4. LOGIN FORM

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", event => {

        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;

        const emailError = document.getElementById("loginEmailError");
        const passwordError = document.getElementById("loginPasswordError");

        emailError.textContent = "";
        passwordError.textContent = "";

        let valid = true;

        if (!isUniversityEmail(email)) {
            emailError.textContent =
                "Enter a valid KU student email address.";
            valid = false;
        }

        if (!password) {
            passwordError.textContent =
                "Please enter your password.";
            valid = false;
        }

        if (valid) {
            alert(
                "Your details are valid. Login will be connected to Django next."
            );
        }

    });

}


// 5. EMAIL VERIFICATION

const verificationForm = document.getElementById("verificationForm");

if (verificationForm) {

    const otpInputs = document.querySelectorAll(".otp-input");

    const verificationEmail = document.getElementById("verificationEmail");

    const savedEmail = sessionStorage.getItem("kejaniVerificationEmail");

    if (savedEmail) {
        verificationEmail.textContent = savedEmail;
    }

    otpInputs.forEach((input, index) => {

        input.addEventListener("input", () => {

            input.value = input.value.replace(/\D/g, "").slice(0, 1);

            if (input.value && index < otpInputs.length - 1) {
                otpInputs[index + 1].focus();
            }

        });

        input.addEventListener("keydown", event => {

            if (
                event.key === "Backspace" &&
                !input.value &&
                index > 0
            ) {
                otpInputs[index - 1].focus();
            }

        });

        input.addEventListener("paste", event => {

            event.preventDefault();

            const pastedCode = event.clipboardData
                .getData("text")
                .replace(/\D/g, "")
                .slice(0, 6);

            pastedCode.split("").forEach((digit, digitIndex) => {
                if (otpInputs[digitIndex]) {
                    otpInputs[digitIndex].value = digit;
                }
            });

            const nextEmpty = [...otpInputs].find(input => !input.value);

            if (nextEmpty) {
                nextEmpty.focus();
            } else {
                otpInputs[otpInputs.length - 1].focus();
            }

        });

    });


    verificationForm.addEventListener("submit", event => {

        event.preventDefault();

        const code = [...otpInputs]
            .map(input => input.value)
            .join("");

        const error = document.getElementById("otpError");

        error.textContent = "";

        if (code.length !== 6) {
            error.textContent = "Please enter all six digits.";
            return;
        }

        // Temporary frontend demonstration.
        // We will verify the real code through Django later.

        alert("Your six-digit code has been entered successfully. Backend verification comes next.");

    });


    // 6. RESEND CODE COUNTDOWN

    const resendButton = document.getElementById("resendCode");
    const resendTimer = document.getElementById("resendTimer");

    let countdown;

    function startResendCountdown() {

        let seconds = 45;

        resendButton.disabled = true;
        resendButton.style.opacity = "0.5";

        resendTimer.textContent = `(0:${seconds})`;

        clearInterval(countdown);

        countdown = setInterval(() => {

            seconds--;

            resendTimer.textContent =
                `(0:${String(seconds).padStart(2, "0")})`;

            if (seconds <= 0) {

                clearInterval(countdown);

                resendButton.disabled = false;
                resendButton.style.opacity = "1";

                resendTimer.textContent = "";

            }

        }, 1000);

    }

    resendButton.addEventListener("click", () => {

        // Actual email resending will be handled by Django.

        alert("The resend function will be connected to the email service.");

        startResendCountdown();

    });

    startResendCountdown();

}

/* =========================================
   KEJANI ONBOARDING FUNCTIONALITY
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const onboardingForm = document.getElementById("onboardingForm");

    // Only run this code on the onboarding page.
    if (!onboardingForm) return;

    const stages = document.querySelectorAll(".onboarding-stage");
    const progressSteps = document.querySelectorAll(".progress-step");
    const progressLines = document.querySelectorAll(".progress-line");

    let currentStage = 1;

    // -------------------------------------
    // SHOW A PARTICULAR STAGE
    // -------------------------------------

    function showStage(stageNumber) {

        currentStage = stageNumber;

        stages.forEach(function (stage) {
            const stageNumberInForm = Number(stage.dataset.stage);

            stage.hidden = stageNumberInForm !== stageNumber;
            stage.classList.toggle(
                "active",
                stageNumberInForm === stageNumber
            );
        });

        progressSteps.forEach(function (step) {
            const stepNumber = Number(step.dataset.progress);

            step.classList.toggle(
                "active",
                stepNumber === stageNumber
            );

            step.classList.toggle(
                "completed",
                stepNumber < stageNumber
            );
        });

        progressLines.forEach(function (line, index) {
            line.classList.toggle(
                "completed",
                index + 1 < stageNumber
            );
        });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    // -------------------------------------
    // VALIDATE THE CURRENT STAGE
    // -------------------------------------

    function validateStage(stageNumber) {

        const currentSection = document.querySelector(
            `.onboarding-stage[data-stage="${stageNumber}"]`
        );

        const requiredFields = currentSection.querySelectorAll(
            "input[required], select[required], textarea[required]"
        );

        for (const field of requiredFields) {

            if (!field.checkValidity()) {
                field.reportValidity();
                field.focus();
                return false;
            }
        }

        return true;
    }

    // -------------------------------------
    // NEXT BUTTONS
    // -------------------------------------

    document.querySelectorAll(".onboarding-next").forEach(function (button) {

        button.addEventListener("click", function () {

            if (!validateStage(currentStage)) return;

            if (currentStage < 3) {
                showStage(currentStage + 1);
            }
        });

    });

    // -------------------------------------
    // BACK BUTTONS
    // -------------------------------------

    document.querySelectorAll(".onboarding-back").forEach(function (button) {

        button.addEventListener("click", function () {

            if (currentStage > 1) {
                showStage(currentStage - 1);
            }
        });

    });

    // -------------------------------------
    // PROFILE PHOTO PREVIEW
    // -------------------------------------

    const profilePhotoInput = document.getElementById("profilePhoto");
    const profilePhotoPreview = document.getElementById("profilePhotoPreview");

    profilePhotoInput.addEventListener("change", function () {

        const file = this.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            alert("Please select an image file.");
            this.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert("Your profile photo must be smaller than 5 MB.");
            this.value = "";
            return;
        }

        const imageURL = URL.createObjectURL(file);

        profilePhotoPreview.innerHTML = "";

        const image = document.createElement("img");
        image.src = imageURL;
        image.alt = "Profile photo preview";

        profilePhotoPreview.appendChild(image);
    });

    // -------------------------------------
    // STUDENT DOCUMENT UPLOADS
    // -------------------------------------

    function handleDocumentUpload(inputId, displayId) {

        const input = document.getElementById(inputId);
        const display = document.getElementById(displayId);

        input.addEventListener("change", function () {

            const file = this.files[0];

            if (!file) {
                display.textContent = "No file selected";
                return;
            }

            const allowedTypes = [
                "image/jpeg",
                "image/png",
                "image/webp"
            ];

            if (!allowedTypes.includes(file.type)) {
                alert("Please upload a JPG, PNG or WEBP image.");
                this.value = "";
                display.textContent = "No file selected";
                return;
            }

            if (file.size > 5 * 1024 * 1024) {
                alert("The file must be smaller than 5 MB.");
                this.value = "";
                display.textContent = "No file selected";
                return;
            }

            display.textContent = "Selected: " + file.name;
        });
    }

    handleDocumentUpload("studentId", "studentIdName");
    handleDocumentUpload("selfieId", "selfieIdName");

    // -------------------------------------
    // FINAL SUBMISSION
    // -------------------------------------

    onboardingForm.addEventListener("submit", function (event) {

        event.preventDefault();

        if (!validateStage(3)) return;

        const submitButton = document.getElementById("completeOnboarding");

        submitButton.disabled = true;
        submitButton.textContent = "Submitting...";

        /*
         * Frontend demonstration only.
         *
         * The form is not yet connected to Django.
         * The uploaded files and preferences are not
         * being saved to the database at this stage.
         */

        alert(
            "Your onboarding information has passed the frontend checks! " +
            "The next step is connecting this form to the Kejani backend."
        );

        submitButton.disabled = false;
        submitButton.textContent = "Complete onboarding";

    });

    // Start at the Profile stage.
    showStage(1);

});


/* =========================================
   KEJANI STUDENT DASHBOARD JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    // Only run dashboard functionality on the dashboard page
    const dashboardPage = document.querySelector(".dashboard-page");

    if (!dashboardPage) return;


    // MOBILE NAVIGATION
    const mobileMenuToggle = document.getElementById("mobileMenuToggle");
    const dashboardNav = document.getElementById("dashboardNav");

    if (mobileMenuToggle && dashboardNav) {
        mobileMenuToggle.addEventListener("click", function () {
            dashboardNav.classList.toggle("open");
        });

        dashboardNav.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () {
                dashboardNav.classList.remove("open");
            });
        });
    }


    // SAVE AND UNSAVE PROPERTIES
    const saveButtons = document.querySelectorAll(".save-listing");
    const savedCount = document.getElementById("savedCount");
    const savedEmptyMessage = document.getElementById("savedEmptyMessage");

    function updateSavedCount() {
        const savedListings = document.querySelectorAll(
            '.save-listing[data-saved="true"]'
        );

        const count = savedListings.length;

        if (savedCount) {
            savedCount.textContent = count;
        }

        if (savedEmptyMessage) {
            savedEmptyMessage.hidden = count > 0;

            if (count > 0) {
                savedEmptyMessage.textContent =
                    "You have saved " + count +
                    " propert" + (count === 1 ? "y." : "ies.");
            } else {
                savedEmptyMessage.textContent =
                    "You haven't saved any properties yet. Tap the ♡ on a listing to save it.";
            }
        }
    }

    saveButtons.forEach(function (button) {
        button.addEventListener("click", function () {
            const isSaved = button.dataset.saved === "true";

            button.dataset.saved = isSaved ? "false" : "true";
            button.classList.toggle("saved", !isSaved);
            button.textContent = isSaved ? "♡" : "♥";

            updateSavedCount();
        });
    });


    // ACCOMMODATION SEARCH AND FILTERING
    const searchButton = document.getElementById("searchButton");
    const locationSearch = document.getElementById("locationSearch");
    const budgetSearch = document.getElementById("budgetSearch");
    const typeSearch = document.getElementById("typeSearch");
    const listingCards = document.querySelectorAll(".listing-card");
    const noListingsMessage = document.getElementById("noListingsMessage");

    if (searchButton) {
        searchButton.addEventListener("click", function () {

            const selectedLocation = locationSearch.value;
            const maximumBudget = Number(budgetSearch.value);
            const selectedType = typeSearch.value;

            let visibleCount = 0;

            listingCards.forEach(function (card) {

                const location = card.dataset.location;
                const rent = Number(card.dataset.rent);
                const type = card.dataset.type;

                const matchesLocation =
                    !selectedLocation || location === selectedLocation;

                const matchesBudget =
                    !maximumBudget || rent <= maximumBudget;

                const matchesType =
                    !selectedType || type === selectedType;

                const matches =
                    matchesLocation && matchesBudget && matchesType;

                card.hidden = !matches;

                if (matches) {
                    visibleCount++;
                }
            });

            if (noListingsMessage) {
                noListingsMessage.hidden = visibleCount !== 0;
            }
        });
    }


    // PROPERTY DETAILS PLACEHOLDER
    const propertyButtons = document.querySelectorAll(".view-property-button");

    propertyButtons.forEach(function (button) {
        button.addEventListener("click", function () {
            alert(
                "Property details will be available when we connect the accommodation listings to the Kejani backend."
            );
        });
    });


    // NOTIFICATIONS PLACEHOLDER
    const notificationButton = document.getElementById("notificationButton");

    if (notificationButton) {
        notificationButton.addEventListener("click", function () {
            alert("You don't have any new notifications yet.");
        });
    }


    // INITIALISE SAVED COUNT
    updateSavedCount();

});
