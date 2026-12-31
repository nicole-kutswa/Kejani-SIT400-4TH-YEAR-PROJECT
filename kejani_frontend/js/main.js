// ========================================
// KEJANI AUTHENTICATION INTERACTIONS
// ========================================

const API_BASE_URL = "http://127.0.0.1:8000/api";

// ========================================
// 1. SHOW / HIDE PASSWORD
// ========================================

document.querySelectorAll(".password-toggle").forEach((button) => {
  button.addEventListener("click", () => {
    const inputId = button.dataset.toggle;
    const passwordInput = document.getElementById(inputId);

    if (!passwordInput) return;

    if (passwordInput.type === "password") {
      passwordInput.type = "text";
      button.textContent = "Hide";
    } else {
      passwordInput.type = "password";
      button.textContent = "Show";
    }
  });
});

// ========================================
// 2. UNIVERSITY EMAIL VALIDATION
// ========================================

function isUniversityEmail(email) {
  return /^[a-zA-Z0-9._%+-]+@students\.ku\.ac\.ke$/i.test(email);
}

// ========================================
// **LOAD LOGGED-IN STUDENT DETAILS
// ========================================

async function loadLoggedInStudent() {
  const token =
    localStorage.getItem("kejaniToken") ||
    sessionStorage.getItem("kejaniToken");

  if (!token) return;

  try {
    const response = await fetch(`${API_BASE_URL}/profile/`, {
      headers: {
        Authorization: `Token ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error("Could not load student profile.");
    }

    const student = await response.json();
    const profile = student.profile || {};

    const fullName =
      `${student.first_name || ""} ${student.last_name || ""}`.trim() ||
      student.username;

    const initials = fullName.charAt(0).toUpperCase();

    // Navigation profile
    const navName = document.getElementById("navUserName");
    const navAvatar = document.getElementById("navUserAvatar");

    if (navName) navName.textContent = fullName;
    if (navAvatar) navAvatar.textContent = initials;

    // Main profile header
    const profileName = document.getElementById("profileFullName");
    const profileAvatar = document.getElementById("profileAvatarInitial");
    const profileEmail = document.getElementById("profileEmail");
    const profileAcademic = document.getElementById("profileAcademic");
    const profileBio = document.getElementById("profileBio");
    const verifiedBadge = document.getElementById("profileVerifiedBadge");
    if (verifiedBadge) {
      verifiedBadge.hidden = student.verification_status !== "approved";
    }

    if (profileName) profileName.textContent = fullName;
    if (profileAvatar) profileAvatar.textContent = initials;
    if (profileEmail) profileEmail.textContent = student.email;

    if (profileAcademic) {
      const course = profile.course || "Course not provided";
      const year = profile.year_of_study
        ? `${profile.year_of_study}${["st", "nd", "rd"][profile.year_of_study - 1] || "th"} year`
        : "Year not provided";

      profileAcademic.textContent = `${profile.university || "Kenyatta University"} · ${course}, ${year}`;
    }

    if (profileBio) {
      profileBio.textContent = profile.bio || "No bio added yet.";
    }
  } catch (error) {
    console.error("Profile loading error:", error);
  }
}
document.addEventListener("DOMContentLoaded", loadLoggedInStudent);

// ========================================
// 3. REGISTRATION FORM
// ========================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {
  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("fullName").value.trim();
    const university = document.getElementById("university").value.trim();
    const regNumber = document
      .getElementById("regNumber")
      .value.trim()
      .toUpperCase();
    const phone = document
      .getElementById("phoneNumber")
      .value.replace(/\s+/g, "");
    const email = document
      .getElementById("registerEmail")
      .value.trim()
      .toLowerCase();
    const password = document.getElementById("registerPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const terms = document.getElementById("termsAccepted").checked;

    const errors = {
      name: document.getElementById("nameError"),
      university: document.getElementById("universityError"),
      regNumber: document.getElementById("regNumberError"),
      phone: document.getElementById("phoneError"),
      email: document.getElementById("emailError"),
      password: document.getElementById("passwordError"),
      confirm: document.getElementById("confirmError"),
      terms: document.getElementById("termsError"),
    };

    Object.values(errors).forEach((error) => {
      if (error) error.textContent = "";
    });

    let valid = true;

    const nameParts = name.split(/\s+/).filter(Boolean);

    if (nameParts.length < 2) {
      errors.name.textContent = "Please enter your first and last name.";
      valid = false;
    }

    if (!university) {
      errors.university.textContent = "University is required.";
      valid = false;
    }

    const regPattern = /^[A-Z0-9]{2,6}\/(?:[A-Z]\/)?\d{3,6}\/\d{4}$/;

    if (!regNumber) {
      errors.regNumber.textContent = "Please enter your registration number.";
      valid = false;
    } else if (!regPattern.test(regNumber)) {
      errors.regNumber.textContent = "Use a valid format like J31/4468/2023.";
      valid = false;
    }

    const phonePattern = /^(?:0[17]\d{8}|\+?254[17]\d{8})$/;

    if (!phone) {
      errors.phone.textContent = "Please enter your phone number.";
      valid = false;
    } else if (!phonePattern.test(phone)) {
      errors.phone.textContent = "Use a valid Kenyan number (e.g. 0712345678).";
      valid = false;
    }

    if (!isUniversityEmail(email)) {
      errors.email.textContent = "Please use a valid KU student email address.";
      valid = false;
    }

    if (password.length < 8) {
      errors.password.textContent =
        "Your password must contain at least 8 characters.";
      valid = false;
    }

    if (password !== confirmPassword) {
      errors.confirm.textContent = "Your passwords do not match.";
      valid = false;
    }

    if (!terms) {
      errors.terms.textContent =
        "Please accept the Terms of Service and Privacy Policy.";
      valid = false;
    }

    if (!valid) return;

    // Prepare registration data

    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(" ");

    const registrationData = {
      username: email,
      email: email,
      password: password,
      first_name: firstName,
      last_name: lastName,
      university: university,
      registration_number: regNumber,
      phone_number: phone,
    };

    const submitButton = registerForm.querySelector('button[type="submit"]');
    const originalButtonText = submitButton.textContent;

    submitButton.disabled = true;
    submitButton.textContent = "Creating account...";

    try {
      const response = await fetch(`${API_BASE_URL}/auth/register/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(registrationData),
      });

      const data = await response.json();

      if (!response.ok) {
        const fieldMap = {
          username: "email",
          email: "email",
          password: "password",
          first_name: "name",
          last_name: "name",
          university: "university",
          registration_number: "regNumber",
          phone_number: "phone",
        };

        let displayedError = false;

        Object.entries(data).forEach(([field, messages]) => {
          const errorKey = fieldMap[field];

          if (errorKey && errors[errorKey]) {
            errors[errorKey].textContent = Array.isArray(messages)
              ? messages.join(" ")
              : messages;

            displayedError = true;
          }
        });

        if (!displayedError) {
          alert(
            data.detail ||
              "Registration failed. Please check your details and try again.",
          );
        }

        return;
      }

      sessionStorage.setItem("kejaniVerificationEmail", email);

      alert(
        "Your account has been created! Please check your university email for your verification code.",
      );

      window.location.href = "verify-email.html";
    } catch (error) {
      console.error("Registration error:", error);

      alert(
        "Unable to connect to Kejani's server. Please ensure Django is running and try again.",
      );
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = originalButtonText;
    }
  });
}

// ========================================
// 4. LOGIN FORM
// Django login integration
// ========================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document
      .getElementById("loginEmail")
      .value.trim()
      .toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const rememberMe = document.getElementById("rememberMe").checked;

    const emailError = document.getElementById("loginEmailError");
    const passwordError = document.getElementById("loginPasswordError");

    const loginButton = loginForm.querySelector('button[type="submit"]');

    // Clear previous errors
    emailError.textContent = "";
    passwordError.textContent = "";

    let valid = true;

    // Validate email
    if (!isUniversityEmail(email)) {
      emailError.textContent = "Enter a valid KU student email address.";
      valid = false;
    }

    // Validate password
    if (!password) {
      passwordError.textContent = "Please enter your password.";
      valid = false;
    }

    if (!valid) return;

    // Disable button while logging in
    const originalButtonText = loginButton.textContent;
    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: email,
          password: password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail ||
            data.error ||
            "Login failed. Please check your email and password.",
        );
      }

      // Confirm that Django returned an authentication token
      if (!data.token) {
        throw new Error(
          "Login succeeded, but no authentication token was returned.",
        );
      }

      // Store login information according to Remember me
      const storage = rememberMe ? localStorage : sessionStorage;

      // Remove any previously stored credentials
      localStorage.removeItem("kejaniToken");
      localStorage.removeItem("kejaniUserId");
      localStorage.removeItem("kejaniUsername");

      sessionStorage.removeItem("kejaniToken");
      sessionStorage.removeItem("kejaniUserId");
      sessionStorage.removeItem("kejaniUsername");

      // Save the new authentication details
      storage.setItem("kejaniToken", data.token);
      storage.setItem("kejaniUserId", data.user_id);
      storage.setItem("kejaniUsername", data.username);

      // Successful login
      alert("Welcome back to Kejani!");

      // Redirect to the matches page
      window.location.href = "matches.html";
    } catch (error) {
      console.error("Login error:", error);

      passwordError.textContent =
        error.message || "Something went wrong. Please try again.";
    } finally {
      loginButton.disabled = false;
      loginButton.textContent = originalButtonText;
    }
  });
}

// ========================================
// 5. EMAIL VERIFICATION - DJANGO API
// ========================================

const verificationForm = document.getElementById("verificationForm");

if (verificationForm) {
  const otpInputs = document.querySelectorAll(".otp-input");
  const verificationEmail = document.getElementById("verificationEmail");
  const otpError = document.getElementById("otpError");
  const verifyButton = verificationForm.querySelector('button[type="submit"]');

  const savedEmail = sessionStorage.getItem("kejaniVerificationEmail");

  // Display the student's email

  if (savedEmail && verificationEmail) {
    verificationEmail.textContent = savedEmail;
  }

  // If the student opens this page without registering first

  if (!savedEmail && otpError) {
    otpError.textContent =
      "No registration email found. Please register first.";
  }

  // OTP input behaviour

  otpInputs.forEach((input, index) => {
    input.addEventListener("input", () => {
      input.value = input.value.replace(/\D/g, "").slice(0, 1);

      if (input.value && index < otpInputs.length - 1) {
        otpInputs[index + 1].focus();
      }

      otpError.textContent = "";
    });

    input.addEventListener("keydown", (event) => {
      if (event.key === "Backspace" && !input.value && index > 0) {
        otpInputs[index - 1].focus();
      }
    });

    // Allow pasting the complete six-digit code

    input.addEventListener("paste", (event) => {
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

      const nextEmpty = [...otpInputs].find((input) => !input.value);

      if (nextEmpty) {
        nextEmpty.focus();
      } else {
        otpInputs[otpInputs.length - 1].focus();
      }

      otpError.textContent = "";
    });
  });

  // ========================================
  // SUBMIT OTP TO DJANGO
  // ========================================

  verificationForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const code = [...otpInputs].map((input) => input.value).join("");

    otpError.textContent = "";

    if (!savedEmail) {
      otpError.textContent =
        "Please register first so we can identify your account.";
      return;
    }

    if (code.length !== 6) {
      otpError.textContent = "Please enter all six digits.";
      return;
    }

    const originalButtonText = verifyButton.textContent;

    verifyButton.disabled = true;
    verifyButton.textContent = "Verifying...";

    try {
      const response = await fetch(`${API_BASE_URL}/auth/verify-email/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: savedEmail,
          code: code,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        otpError.textContent =
          data.detail ||
          data.error ||
          "Verification failed. Please check your code and try again.";

        return;
      }

      // Verification successful

      alert("Your email has been verified successfully! Welcome to Kejani.");

      sessionStorage.removeItem("kejaniVerificationEmail");

      window.location.href = "login.html";
    } catch (error) {
      console.error("Email verification error:", error);

      otpError.textContent =
        "Unable to connect to the server. Please try again.";
    } finally {
      verifyButton.disabled = false;
      verifyButton.textContent = originalButtonText;
    }
  });
}

// ========================================
// 6. RESEND VERIFICATION CODE
// ========================================

const resendButton = document.getElementById("resendCode");
const resendTimer = document.getElementById("resendTimer");

if (resendButton && resendTimer) {
  let countdown;

  function startResendCountdown() {
    let seconds = 45;

    resendButton.disabled = true;
    resendButton.style.opacity = "0.5";

    resendTimer.textContent = `(0:${String(seconds).padStart(2, "0")})`;

    clearInterval(countdown);

    countdown = setInterval(() => {
      seconds--;

      resendTimer.textContent = `(0:${String(seconds).padStart(2, "0")})`;

      if (seconds <= 0) {
        clearInterval(countdown);

        resendButton.disabled = false;
        resendButton.style.opacity = "1";

        resendTimer.textContent = "";
      }
    }, 1000);
  }

  resendButton.addEventListener("click", async () => {
    const email = sessionStorage.getItem("kejaniVerificationEmail");

    if (!email) {
      alert("Please register first.");
      return;
    }

    resendButton.disabled = true;
    resendButton.style.opacity = "0.5";
    resendButton.textContent = "Sending...";

    try {
      const response = await fetch(`${API_BASE_URL}/auth/resend-code/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: email }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to resend verification code.");
      }

      alert(data.detail);

      // Start countdown only after a successful request
      startResendCountdown();
    } catch (error) {
      console.error("Resend code error:", error);

      alert(error.message || "Unable to resend your code. Please try again.");

      resendButton.disabled = false;
      resendButton.style.opacity = "1";
    } finally {
      resendButton.textContent = "Resend code";
    }
  });

  // Preserve the initial countdown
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

  const API_URL = "http://127.0.0.1:8000/api/onboarding/";

  let currentStage = 1;

  // -------------------------------------
  // SHOW A PARTICULAR STAGE
  // -------------------------------------

  function showStage(stageNumber) {
    currentStage = stageNumber;

    stages.forEach(function (stage) {
      const number = Number(stage.dataset.stage);

      stage.hidden = number !== stageNumber;
      stage.classList.toggle("active", number === stageNumber);
    });

    progressSteps.forEach(function (step) {
      const number = Number(step.dataset.progress);

      step.classList.toggle("active", number === stageNumber);
      step.classList.toggle("completed", number < stageNumber);
    });

    progressLines.forEach(function (line, index) {
      line.classList.toggle("completed", index + 1 < stageNumber);
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // -------------------------------------
  // VALIDATE THE CURRENT STAGE
  // -------------------------------------

  function validateStage(stageNumber) {
    const section = document.querySelector(
      `.onboarding-stage[data-stage="${stageNumber}"]`,
    );

    const requiredFields = section.querySelectorAll(
      "input[required], select[required], textarea[required]",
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

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      alert("Please select a JPG, PNG or WEBP image.");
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

      const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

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
  // GET AUTHENTICATION TOKEN
  // -------------------------------------

  function getAuthToken() {
    return (
      localStorage.getItem("kejaniToken") ||
      sessionStorage.getItem("kejaniToken")
    );
  }

  // -------------------------------------
  // DISPLAY SUCCESS MESSAGE
  // -------------------------------------

  function showSuccessMessage() {
    onboardingForm.hidden = true;

    document.querySelector(".progress-steps").hidden = true;

    const successMessage = document.createElement("section");

    successMessage.className = "onboarding-card";
    successMessage.innerHTML = `
            <div class="onboarding-card-heading">
                <h2>Onboarding completed!</h2>
                <p>
                    Your information has been submitted successfully.
                </p>
            </div>

            <div class="verification-notice">
                <span class="verification-icon">✓</span>
                <div>
                    <strong>Your identity verification is pending.</strong>
                    <p>
                        Our administrator will review your student ID
                        and selfie. You will be able to access the
                        student discovery features once your identity
                        has been approved.
                    </p>
                </div>
            </div>
        `;

    onboardingForm.insertAdjacentElement("afterend", successMessage);
  }

  // -------------------------------------
  // FINAL SUBMISSION TO DJANGO
  // -------------------------------------

  onboardingForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    console.log("ONBOARDING SUBMIT HANDLER FIRED");

    if (!validateStage(3)) {
      console.log("STAGE 3 VALIDATION FAILED");
      return;
    }

    console.log("VALIDATION PASSED. PREPARING REQUEST.");

    const submitButton = document.getElementById("completeOnboarding");
    const token = getAuthToken();

    if (!token) {
      alert("Your login session could not be found. Please log in again.");
      window.location.href = "login.html";
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Submitting...";

    try {
      const formData = new FormData(onboardingForm);

      console.log("SENDING ONBOARDING REQUEST TO:", API_URL);

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          Authorization: `Token ${token}`,
        },
        body: formData,
      });

      console.log("DJANGO RESPONSE STATUS:", response.status);

      const data = await response.json();

      if (!response.ok) {
        console.error("Onboarding submission error:", data);

        const errorMessage =
          data.error ||
          data.detail ||
          data.profile_errors ||
          data.preferences_errors ||
          data.verification_errors ||
          "Something went wrong. Please check your information and try again.";

        alert(
          typeof errorMessage === "string"
            ? errorMessage
            : JSON.stringify(errorMessage),
        );

        return;
      }

      console.log("Onboarding response:", data);

      showSuccessMessage();
    } catch (error) {
      console.error("Network error:", error);

      alert(
        "We could not connect to the Kejani server. " +
          "Please check that your Django server is running and try again.",
      );
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Complete onboarding";
    }
  });

  // Start at the Profile stage.
  showStage(1);
}); // End of onboarding DOMContentLoaded event listener

/* =========================================
   KEJANI MATCHES PAGE JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", function () {
  const matchesPage = document.querySelector(".matches-page");
  if (!matchesPage) return;

  // Mobile nav toggle
  const mobileMenuToggle = document.getElementById("mobileMenuToggle");
  const dashboardNav = document.getElementById("dashboardNav");
  if (mobileMenuToggle && dashboardNav) {
    mobileMenuToggle.addEventListener("click", function () {
      dashboardNav.classList.toggle("open");
    });
  }

  // Sample matches data (will later come from Django + MySQL API)
  let matchesData = [
    {
      id: 1,
      name: "Amina",
      age: 21,
      verified: true,
      isNew: true,
      score: 87,
      university: "Kenyatta University",
      course: "BSc Information Technology",
      year: "Year 3",
      budget: 8000,
      location: "Githurai",
      sleep: "10pm–12am",
      guests: "Sometimes",
      smoking: "No",
      pets: "No pets",
      tags: ["Night owl", "Non-smoker", "Tidy"],
      bio: "Quiet, tidy and always up early. Looking for a roommate near campus who respects study time.",
      photo:
        "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=700",
      compatibility: {
        Budget: 90,
        Location: 100,
        Cleanliness: 80,
        "Study habits": 100,
        Smoking: 100,
        Guests: 60,
      },
      matchedAt: 4,
    },
    {
      id: 2,
      name: "Faith",
      age: 22,
      verified: true,
      isNew: true,
      score: 92,
      university: "Kenyatta University",
      course: "BSc Computer Science",
      year: "Year 4",
      budget: 7500,
      location: "Roysambu",
      sleep: "10pm–12am",
      guests: "Rarely",
      smoking: "No",
      pets: "No pets",
      tags: ["Library", "Non-smoker", "Very tidy"],
      bio: "Fourth-year CS student focused on my capstone project. Clean, organized, and easy to live with.",
      photo:
        "https://images.unsplash.com/photo-1523824921871-d6f1a15151f1?w=700",
      compatibility: {
        Budget: 95,
        Location: 90,
        Cleanliness: 95,
        "Study habits": 90,
        Smoking: 100,
        Guests: 85,
      },
      matchedAt: 3,
    },
    {
      id: 3,
      name: "Wanjiku",
      age: 20,
      verified: true,
      isNew: false,
      score: 84,
      university: "Kenyatta University",
      course: "Bachelor of Commerce",
      year: "Year 2",
      budget: 6500,
      location: "Kahawa Wendani",
      sleep: "Before 10pm",
      guests: "Sometimes",
      smoking: "No",
      pets: "Fine with pets",
      tags: ["Early bird", "Non-smoker", "Friendly"],
      bio: "Friendly, loves cooking on weekends, and keeps shared spaces spotless.",
      photo:
        "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=700",
      compatibility: {
        Budget: 85,
        Location: 80,
        Cleanliness: 85,
        "Study habits": 75,
        Smoking: 100,
        Guests: 80,
      },
      matchedAt: 2,
    },
    {
      id: 4,
      name: "Brenda",
      age: 21,
      verified: false,
      isNew: false,
      score: 79,
      university: "Kenyatta University",
      course: "BSc Economics",
      year: "Year 3",
      budget: 7000,
      location: "Juja",
      sleep: "After 12am",
      guests: "Sometimes",
      smoking: "No",
      pets: "No pets",
      tags: ["At home", "Non-smoker", "Chill"],
      bio: "Looking for a calm apartment near campus with reliable Wi-Fi and water.",
      photo:
        "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=700",
      compatibility: {
        Budget: 80,
        Location: 75,
        Cleanliness: 80,
        "Study habits": 75,
        Smoking: 100,
        Guests: 65,
      },
      matchedAt: 1,
    },
  ];

  const matchesGrid = document.getElementById("matchesGrid");
  const emptyState = document.getElementById("matchesEmptyState");
  const searchInput = document.getElementById("matchSearchInput");
  const sortSelect = document.getElementById("matchSortSelect");
  const filterPills = document.querySelectorAll(".filter-pill");
  const countAll = document.getElementById("countAll");

  let activeFilter = "all";
  let selectedMatchId = null;

  function getFilteredMatches() {
    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const sortBy = sortSelect ? sortSelect.value : "score";

    let filtered = matchesData.filter(function (m) {
      const matchesQuery =
        !query ||
        m.name.toLowerCase().includes(query) ||
        m.course.toLowerCase().includes(query) ||
        m.location.toLowerCase().includes(query);

      let matchesPill = true;
      if (activeFilter === "high") matchesPill = m.score >= 85;
      if (activeFilter === "new") matchesPill = m.isNew;
      if (activeFilter === "verified") matchesPill = m.verified;

      return matchesQuery && matchesPill;
    });

    if (sortBy === "score") {
      filtered.sort((a, b) => b.score - a.score);
    } else if (sortBy === "budget-low") {
      filtered.sort((a, b) => a.budget - b.budget);
    } else if (sortBy === "recent") {
      filtered.sort((a, b) => b.matchedAt - a.matchedAt);
    }

    return filtered;
  }

  function renderMatches() {
    if (!matchesGrid) return;
    const list = getFilteredMatches();

    if (countAll) countAll.textContent = matchesData.length;

    if (list.length === 0) {
      matchesGrid.innerHTML = "";
      if (emptyState) emptyState.hidden = false;
      return;
    }

    if (emptyState) emptyState.hidden = true;

    matchesGrid.innerHTML = list
      .map(function (m) {
        return `
                <article class="match-card">
                    <div class="match-card-image">
                        <img src="${m.photo}" alt="${m.name}">
                        ${m.isNew ? '<span class="match-new-badge">New</span>' : ""}
                        <span class="match-score-pill">${m.score}% match</span>
                    </div>

                    <div class="match-card-body">
                        <div class="match-name-row">
                            <h3>
                                ${m.name}, ${m.age}
                                ${m.verified ? '<span class="verified-check" title="Verified student">✓</span>' : ""}
                            </h3>
                        </div>

                        <p class="match-course">${m.course} · ${m.year}</p>
                        <p class="match-budget-location">KSh ${m.budget.toLocaleString()}/mo · ${m.location}</p>

                        <div class="match-tags">
                            ${m.tags.map((tag) => `<span>${tag}</span>`).join("")}
                        </div>

                        <div class="match-card-actions">
                            <a href="messages.html?match=${m.id}" class="btn-message">Send a message</a>
                            <button class="btn-view-profile" data-id="${m.id}">View profile</button>
                        </div>
                    </div>
                </article>
            `;
      })
      .join("");

    document.querySelectorAll(".btn-view-profile").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openProfileModal(parseInt(btn.dataset.id, 10));
      });
    });
  }

  // Modal Elements
  const profileModal = document.getElementById("profileModal");
  const modalCloseBtn = document.getElementById("modalCloseBtn");
  const modalPhoto = document.getElementById("modalPhoto");
  const modalMatchBadge = document.getElementById("modalMatchBadge");
  const modalName = document.getElementById("modalName");
  const modalMeta = document.getElementById("modalMeta");
  const modalBio = document.getElementById("modalBio");
  const modalLifestyleGrid = document.getElementById("modalLifestyleGrid");
  const modalCompatibilityBars = document.getElementById(
    "modalCompatibilityBars",
  );
  const modalMessageBtn = document.getElementById("modalMessageBtn");
  const modalUnmatchBtn = document.getElementById("modalUnmatchBtn");
  const modalReportBtn = document.getElementById("modalReportBtn");

  function openProfileModal(id) {
    const match = matchesData.find((m) => m.id === id);
    if (!match || !profileModal) return;

    selectedMatchId = id;
    modalPhoto.src = match.photo;
    modalPhoto.alt = match.name;
    modalMatchBadge.textContent = match.score + "% match";
    modalName.innerHTML = `${match.name}, ${match.age} ${match.verified ? '<span class="verified-check">✓</span>' : ""}`;
    modalMeta.textContent = `${match.university} · ${match.course}, ${match.year}`;
    modalBio.textContent = match.bio;
    modalMessageBtn.href = `messages.html?match=${match.id}`;

    modalLifestyleGrid.innerHTML = `
            <div class="lifestyle-item"><span>Budget</span><strong>KSh ${match.budget.toLocaleString()}/mo</strong></div>
            <div class="lifestyle-item"><span>Location</span><strong>${match.location}</strong></div>
            <div class="lifestyle-item"><span>Sleep</span><strong>${match.sleep}</strong></div>
            <div class="lifestyle-item"><span>Guests</span><strong>${match.guests}</strong></div>
            <div class="lifestyle-item"><span>Smoking</span><strong>${match.smoking}</strong></div>
            <div class="lifestyle-item"><span>Pets</span><strong>${match.pets}</strong></div>
        `;

    modalCompatibilityBars.innerHTML = Object.entries(match.compatibility)
      .map(function ([label, pct]) {
        return `
                <div class="compat-bar-row">
                    <span class="compat-bar-label">${label}</span>
                    <div class="compat-bar-track">
                        <div class="compat-bar-fill" style="width: ${pct}%;"></div>
                    </div>
                    <span class="compat-bar-pct">${pct}%</span>
                </div>
            `;
      })
      .join("");

    profileModal.hidden = false;
    profileModal.setAttribute("aria-hidden", "false");
  }

  function closeProfileModal() {
    if (!profileModal) return;
    profileModal.hidden = true;
    profileModal.setAttribute("aria-hidden", "true");
    selectedMatchId = null;
  }

  if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeProfileModal);
  if (profileModal) {
    profileModal.addEventListener("click", function (e) {
      if (e.target === profileModal) closeProfileModal();
    });
  }

  if (modalUnmatchBtn) {
    modalUnmatchBtn.addEventListener("click", function () {
      if (!selectedMatchId) return;
      const match = matchesData.find((m) => m.id === selectedMatchId);
      if (match && confirm(`Remove ${match.name} from your matches?`)) {
        matchesData = matchesData.filter((m) => m.id !== selectedMatchId);
        closeProfileModal();
        renderMatches();
      }
    });
  }

  if (modalReportBtn) {
    modalReportBtn.addEventListener("click", function () {
      document.body.style.transition = "opacity 0.4s ease";
      document.body.style.opacity = "0";

      setTimeout(function () {
        window.location.href = "report.html";
      }, 400);
    });
  }

  // Events
  filterPills.forEach(function (pill) {
    pill.addEventListener("click", function () {
      filterPills.forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      activeFilter = pill.dataset.filter;
      renderMatches();
    });
  });

  if (searchInput) searchInput.addEventListener("input", renderMatches);
  if (sortSelect) sortSelect.addEventListener("change", renderMatches);

  // Initial render
  renderMatches();
});

/* =========================================
   KEJANI LISTINGS PAGE JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", function () {
  const listingsPage = document.querySelector(".listings-page");
  if (!listingsPage) return;

  // Mobile nav toggle
  const mobileMenuToggle = document.getElementById("mobileMenuToggle");
  const dashboardNav = document.getElementById("dashboardNav");
  if (mobileMenuToggle && dashboardNav) {
    mobileMenuToggle.addEventListener("click", function () {
      dashboardNav.classList.toggle("open");
    });
  }

  // Sample listings data (to be replaced by Django + MySQL API)
  const listingsData = [
    {
      id: 1,
      title: "Modern Shared Apartment",
      type: "Shared apartment",
      location: "Juja",
      address: "Juja South, near Gate A",
      rent: 6500,
      deposit: 6500,
      distanceKm: 1.4,
      verified: true,
      badge: "Popular",
      occupants: "2 occupants",
      amenities: ["Furnished", "Wi-Fi", "Water 24/7", "Security"],
      description:
        "Bright, well-maintained two-bedroom shared apartment ideal for students looking for a quiet space with reliable internet and water.",
      photo:
        "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800",
      saved: false,
    },
    {
      id: 2,
      title: "Bright Modern Bedsitter",
      type: "Bedsitter",
      location: "Kahawa Wendani",
      address: "Wendani, off Thika Road",
      rent: 8500,
      deposit: 8500,
      distanceKm: 0.8,
      verified: true,
      badge: "New listing",
      occupants: "Private space",
      amenities: ["Water 24/7", "Security", "Wi-Fi"],
      description:
        "Cosy private bedsitter with large windows, tiled floors, built-in kitchenette, and quick walking access to Kenyatta University.",
      photo:
        "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800",
      saved: false,
    },
    {
      id: 3,
      title: "Cosy Student Single Room",
      type: "Single room",
      location: "Roysambu",
      address: "Roysambu, Mirema Drive",
      rent: 5500,
      deposit: 5500,
      distanceKm: 2.3,
      verified: true,
      badge: "Budget friendly",
      occupants: "Single room",
      amenities: ["Security", "Water 24/7"],
      description:
        "Affordable single room inside a gated compound with CCTV, token electricity, and easy matatu access to campus.",
      photo:
        "https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800",
      saved: false,
    },
    {
      id: 4,
      title: "Spacious Githurai Bedsitter",
      type: "Bedsitter",
      location: "Githurai",
      address: "Githurai 45, near Bypass",
      rent: 6000,
      deposit: 6000,
      distanceKm: 1.9,
      verified: true,
      badge: "Near KU",
      occupants: "Private space",
      amenities: ["Furnished", "Water 24/7", "Security"],
      description:
        "Clean, recently painted bedsitter with wardrobe, study desk, and steady borehole water supply.",
      photo: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800",
      saved: false,
    },
    {
      id: 5,
      title: "Kasarani 1-Bedroom Suite",
      type: "1 Bedroom",
      location: "Kasarani",
      address: "Kasarani, Seasons Road",
      rent: 11500,
      deposit: 11500,
      distanceKm: 3.1,
      verified: false,
      badge: "Spacious",
      occupants: "1–2 occupants",
      amenities: ["Wi-Fi", "Water 24/7", "Security"],
      description:
        "Generously sized one-bedroom unit with a balcony, separate kitchen area, and secure perimeter wall.",
      photo:
        "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800",
      saved: false,
    },
    {
      id: 6,
      title: "Quiet Shared Study Flat",
      type: "Shared apartment",
      location: "Roysambu",
      address: "Roysambu, TRM Drive",
      rent: 7500,
      deposit: 7500,
      distanceKm: 2.0,
      verified: true,
      badge: "Top pick",
      occupants: "2 occupants",
      amenities: ["Furnished", "Wi-Fi", "Security"],
      description:
        "Furnished shared apartment tailored for senior students who value quiet study hours and clean common areas.",
      photo:
        "https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800",
      saved: false,
    },
  ];

  const grid = document.getElementById("listingsGrid");
  const emptyState = document.getElementById("listingsEmptyState");
  const resultsCount = document.getElementById("resultsCount");
  const sortSummary = document.getElementById("sortSummary");

  const searchInput = document.getElementById("listingSearchInput");
  const locationFilter = document.getElementById("listingLocationFilter");
  const typeFilter = document.getElementById("listingTypeFilter");
  const budgetRange = document.getElementById("listingBudgetRange");
  const budgetDisplay = document.getElementById("budgetValueDisplay");
  const amenityCheckboxes = document.querySelectorAll(".amenity-filter");
  const verifiedOnly = document.getElementById("verifiedOnlyFilter");
  const savedOnly = document.getElementById("savedOnlyFilter");
  const sortSelect = document.getElementById("listingSortSelect");
  const resetBtn = document.getElementById("resetListingsFilters");
  const emptyResetBtn = document.getElementById("emptyResetBtn");

  let activeListingId = null;

  function getFilteredListings() {
    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const selectedLocation = locationFilter ? locationFilter.value : "";
    const selectedType = typeFilter ? typeFilter.value : "";
    const maxBudget = budgetRange ? parseInt(budgetRange.value, 10) : Infinity;
    const requireVerified = verifiedOnly ? verifiedOnly.checked : false;
    const requireSaved = savedOnly ? savedOnly.checked : false;
    const selectedAmenities = Array.from(amenityCheckboxes)
      .filter((cb) => cb.checked)
      .map((cb) => cb.value);

    const filtered = listingsData.filter(function (item) {
      const matchesQuery =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.location.toLowerCase().includes(query) ||
        item.address.toLowerCase().includes(query) ||
        item.amenities.some((a) => a.toLowerCase().includes(query));

      const matchesLocation =
        !selectedLocation || item.location === selectedLocation;
      const matchesType = !selectedType || item.type === selectedType;
      const matchesBudget = item.rent <= maxBudget;
      const matchesVerified = !requireVerified || item.verified;
      const matchesSaved = !requireSaved || item.saved;
      const matchesAmenities = selectedAmenities.every((a) =>
        item.amenities.includes(a),
      );

      return (
        matchesQuery &&
        matchesLocation &&
        matchesType &&
        matchesBudget &&
        matchesVerified &&
        matchesSaved &&
        matchesAmenities
      );
    });

    const sortBy = sortSelect ? sortSelect.value : "featured";
    if (sortBy === "rent-asc") {
      filtered.sort((a, b) => a.rent - b.rent);
    } else if (sortBy === "rent-desc") {
      filtered.sort((a, b) => b.rent - a.rent);
    } else if (sortBy === "distance") {
      filtered.sort((a, b) => a.distanceKm - b.distanceKm);
    }

    return filtered;
  }

  function renderListings() {
    if (!grid) return;
    const list = getFilteredListings();

    if (resultsCount) {
      resultsCount.textContent =
        list.length + (list.length === 1 ? " property" : " properties");
    }

    if (sortSummary) {
      sortSummary.textContent =
        list.length === listingsData.length
          ? "Showing all available listings"
          : "Showing " +
            list.length +
            " of " +
            listingsData.length +
            " listings";
    }

    if (list.length === 0) {
      grid.innerHTML = "";
      if (emptyState) emptyState.hidden = false;
      return;
    }

    if (emptyState) emptyState.hidden = true;

    grid.innerHTML = list
      .map(function (item) {
        return `
                <article class="property-card">
                    <div class="property-card-media">
                        <img src="${item.photo}" alt="${item.title}">
                        <span class="property-badge">${item.badge}</span>
                        <button type="button" class="property-save-btn ${item.saved ? "saved" : ""}" data-id="${item.id}">
                            ${item.saved ? "Saved" : "Save"}
                        </button>
                    </div>

                    <div class="property-card-body">
                        <div class="property-meta-line">
                            <span>${item.type} · ${item.distanceKm} km from KU</span>
                            ${item.verified ? '<span class="verified-label">Verified</span>' : ""}
                        </div>

                        <h3>${item.title}</h3>
                        <p class="property-location">${item.address}</p>

                        <div class="property-amenities">
                            ${item.amenities
                              .slice(0, 3)
                              .map((a) => `<span>${a}</span>`)
                              .join("")}
                        </div>

                        <div class="property-card-footer">
                            <div class="property-price">
                                <strong>KSh ${item.rent.toLocaleString()}</strong>
                                <span>/ month</span>
                            </div>
                            <button type="button" class="btn-view-listing" data-id="${item.id}">View details</button>
                        </div>
                    </div>
                </article>
            `;
      })
      .join("");

    grid.querySelectorAll(".property-save-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = parseInt(btn.dataset.id, 10);
        const listing = listingsData.find((l) => l.id === id);
        if (listing) {
          listing.saved = !listing.saved;
          renderListings();
        }
      });
    });

    grid.querySelectorAll(".btn-view-listing").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openPropertyModal(parseInt(btn.dataset.id, 10));
      });
    });
  }

  // Modal logic
  const modal = document.getElementById("propertyModal");
  const modalCloseBtn = document.getElementById("propModalCloseBtn");
  const modalImage = document.getElementById("propModalImage");
  const modalType = document.getElementById("propModalType");
  const modalVerified = document.getElementById("propModalVerified");
  const modalDistance = document.getElementById("propModalDistance");
  const modalTitle = document.getElementById("propModalTitle");
  const modalLocation = document.getElementById("propModalLocation");
  const modalPrice = document.getElementById("propModalPrice");
  const modalDesc = document.getElementById("propModalDesc");
  const modalAmenities = document.getElementById("propModalAmenities");
  const modalTerms = document.getElementById("propModalTerms");
  const modalSaveBtn = document.getElementById("propModalSaveBtn");
  const modalContactBtn = document.getElementById("propModalContactBtn");

  function openPropertyModal(id) {
    const item = listingsData.find((l) => l.id === id);
    if (!item || !modal) return;

    activeListingId = id;
    modalImage.src = item.photo;
    modalImage.alt = item.title;
    modalType.textContent = item.type;
    modalVerified.textContent = item.verified
      ? "Verified poster"
      : "Unverified poster";
    modalDistance.textContent = item.distanceKm + " km from KU";
    modalTitle.textContent = item.title;
    modalLocation.textContent = item.address;
    modalPrice.innerHTML =
      "KSh " + item.rent.toLocaleString() + " <span>/ month</span>";
    modalDesc.textContent = item.description;
    modalAmenities.innerHTML = item.amenities
      .map((a) => `<span>${a}</span>`)
      .join("");
    modalTerms.innerHTML = `
            <div class="prop-term-item"><span>Deposit</span><strong>KSh ${item.deposit.toLocaleString()}</strong></div>
            <div class="prop-term-item"><span>Occupancy</span><strong>${item.occupants}</strong></div>
        `;
    modalSaveBtn.textContent = item.saved
      ? "Remove from saved"
      : "Save listing";

    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
  }

  function closePropertyModal() {
    if (!modal) return;
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    activeListingId = null;
  }

  if (modalCloseBtn)
    modalCloseBtn.addEventListener("click", closePropertyModal);
  if (modal) {
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closePropertyModal();
    });
  }

  if (modalSaveBtn) {
    modalSaveBtn.addEventListener("click", function () {
      if (!activeListingId) return;
      const item = listingsData.find((l) => l.id === activeListingId);
      if (item) {
        item.saved = !item.saved;
        modalSaveBtn.textContent = item.saved
          ? "Remove from saved"
          : "Save listing";
        renderListings();
      }
    });
  }

  if (modalContactBtn) {
    modalContactBtn.addEventListener("click", function () {
      if (!activeListingId) return;
      const item = listingsData.find((l) => l.id === activeListingId);
      if (item) {
        window.location.href = "messages.html?listing=" + item.id;
      }
    });
  }

  function resetAllFilters() {
    if (searchInput) searchInput.value = "";
    if (locationFilter) locationFilter.value = "";
    if (typeFilter) typeFilter.value = "";
    if (budgetRange) {
      budgetRange.value = 12000;
      if (budgetDisplay) budgetDisplay.textContent = "KSh 12,000";
    }
    amenityCheckboxes.forEach((cb) => (cb.checked = false));
    if (verifiedOnly) verifiedOnly.checked = false;
    if (savedOnly) savedOnly.checked = false;
    if (sortSelect) sortSelect.value = "featured";
    renderListings();
  }

  // Event bindings
  if (searchInput) searchInput.addEventListener("input", renderListings);
  if (locationFilter) locationFilter.addEventListener("change", renderListings);
  if (typeFilter) typeFilter.addEventListener("change", renderListings);
  if (budgetRange) {
    budgetRange.addEventListener("input", function () {
      if (budgetDisplay) {
        budgetDisplay.textContent =
          "KSh " + parseInt(budgetRange.value, 10).toLocaleString();
      }
      renderListings();
    });
  }
  amenityCheckboxes.forEach((cb) =>
    cb.addEventListener("change", renderListings),
  );
  if (verifiedOnly) verifiedOnly.addEventListener("change", renderListings);
  if (savedOnly) savedOnly.addEventListener("change", renderListings);
  if (sortSelect) sortSelect.addEventListener("change", renderListings);
  if (resetBtn) resetBtn.addEventListener("click", resetAllFilters);
  if (emptyResetBtn) emptyResetBtn.addEventListener("click", resetAllFilters);

  // Initial render
  renderListings();
});

/* =========================================
   KEJANI DISCOVER / SWIPE PAGE JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", function () {
  const discoverPage = document.querySelector(".discover-page");
  if (!discoverPage) return;

  // Mobile nav toggle
  const mobileMenuToggle = document.getElementById("mobileMenuToggle");
  const dashboardNav = document.getElementById("dashboardNav");
  if (mobileMenuToggle && dashboardNav) {
    mobileMenuToggle.addEventListener("click", function () {
      dashboardNav.classList.toggle("open");
    });
  }

  // Sample candidate profiles (to be replaced by Django + MySQL API)
  const allProfiles = [
    {
      id: 1,
      name: "Amina",
      age: 21,
      gender: "Female",
      verified: true,
      likesYou: true,
      score: 87,
      university: "Kenyatta University",
      course: "BSc IT, Year 3",
      budget: 8000,
      location: "Githurai",
      sleep: "10pm–12am",
      guests: "Sometimes",
      smoking: "Non-smoker",
      pets: "No pets",
      tags: ["Night owl", "Non-smoker", "Tidy"],
      bio: "Quiet, tidy and always up early. Looking for a roommate near campus who respects study time.",
      photo:
        "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=800",
      compatibility: {
        "Budget overlap": 90,
        Location: 100,
        Cleanliness: 80,
        "Study habits": 100,
        Smoking: 100,
        Guests: 60,
      },
    },
    {
      id: 2,
      name: "Faith",
      age: 22,
      gender: "Female",
      verified: true,
      likesYou: true,
      score: 92,
      university: "Kenyatta University",
      course: "BSc Computer Science, Year 4",
      budget: 7500,
      location: "Roysambu",
      sleep: "10pm–12am",
      guests: "Rarely",
      smoking: "Non-smoker",
      pets: "No pets",
      tags: ["Library", "Non-smoker", "Very tidy"],
      bio: "Fourth-year CS student focused on my final project. Clean, organized, and easy to live with.",
      photo:
        "https://images.unsplash.com/photo-1523824921871-d6f1a15151f1?w=800",
      compatibility: {
        "Budget overlap": 95,
        Location: 90,
        Cleanliness: 95,
        "Study habits": 90,
        Smoking: 100,
        Guests: 85,
      },
    },
    {
      id: 3,
      name: "Wanjiku",
      age: 20,
      gender: "Female",
      verified: true,
      likesYou: false,
      score: 84,
      university: "Kenyatta University",
      course: "Bachelor of Commerce, Year 2",
      budget: 6500,
      location: "Kahawa Wendani",
      sleep: "Before 10pm",
      guests: "Sometimes",
      smoking: "Non-smoker",
      pets: "Fine with pets",
      tags: ["Early bird", "Non-smoker", "Friendly"],
      bio: "Friendly, loves cooking on weekends, and keeps shared spaces spotless.",
      photo:
        "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800",
      compatibility: {
        "Budget overlap": 85,
        Location: 80,
        Cleanliness: 85,
        "Study habits": 75,
        Smoking: 100,
        Guests: 80,
      },
    },
    {
      id: 4,
      name: "Brian",
      age: 22,
      gender: "Male",
      verified: true,
      likesYou: false,
      score: 78,
      university: "Kenyatta University",
      course: "BSc Economics, Year 3",
      budget: 7000,
      location: "Juja",
      sleep: "After 12am",
      guests: "Sometimes",
      smoking: "Non-smoker",
      pets: "No pets",
      tags: ["Night owl", "Non-smoker", "Chill"],
      bio: "Looking for a calm shared apartment near campus with reliable Wi-Fi and water.",
      photo:
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800",
      compatibility: {
        "Budget overlap": 80,
        Location: 75,
        Cleanliness: 78,
        "Study habits": 82,
        Smoking: 100,
        Guests: 65,
      },
    },
  ];

  let deckProfiles = [...allProfiles];
  let swipeHistory = [];
  let activeTab = "for-you";
  const discoverTabs = document.querySelectorAll(".discover-tab");
  const likedYouCount = document.getElementById("likedYouCount");

  function updateLikedYouBadge() {
    if (!likedYouCount) return;
    const count = allProfiles.filter((p) => p.likesYou).length;
    likedYouCount.textContent = count;
    likedYouCount.hidden = count === 0;
  }

  function getFilteredProfiles() {
    const loc = locationFilter ? locationFilter.value : "";
    const maxBudget = budgetRange ? parseInt(budgetRange.value, 10) : Infinity;
    const nonSmokerOnly = nonSmokerToggle ? nonSmokerToggle.checked : false;
    const verifiedOnly = verifiedToggle ? verifiedToggle.checked : false;

    return allProfiles.filter(function (p) {
      const matchTab = activeTab === "liked-you" ? p.likesYou : true;
      const matchLoc = !loc || p.location === loc;
      const matchBudget = p.budget <= maxBudget;
      const matchGender =
        selectedGender === "Any" || p.gender === selectedGender;
      const matchStudy =
        selectedStudyHabits.length === 0 ||
        selectedStudyHabits.some((h) => p.tags.includes(h));
      const matchSmoker = !nonSmokerOnly || p.smoking === "Non-smoker";
      const matchVerified = !verifiedOnly || p.verified;
      return (
        matchTab &&
        matchLoc &&
        matchBudget &&
        matchGender &&
        matchStudy &&
        matchSmoker &&
        matchVerified
      );
    });
  }

  discoverTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      const target = tab.dataset.tab;
      if (target === activeTab) return;

      activeTab = target;
      discoverTabs.forEach((t) => {
        const isActive = t.dataset.tab === activeTab;
        t.classList.toggle("active", isActive);
        t.setAttribute("aria-selected", isActive ? "true" : "false");
      });

      swipeHistory = [];
      deckProfiles = getFilteredProfiles();
      renderDeck();
    });
  });

  const swipeDeck = document.getElementById("swipeDeck");
  const deckEmptyState = document.getElementById("discoverEmptyState");
  const swipeActions = document.getElementById("swipeActions");
  const compatOverallText = document.getElementById("compatOverallText");
  const compatBars = document.getElementById("discoverCompatBars");

  // Filters
  const locationFilter = document.getElementById("discoverLocationFilter");
  const budgetRange = document.getElementById("discoverBudgetRange");
  const budgetValue = document.getElementById("discoverBudgetValue");
  const genderPills = document.querySelectorAll(
    "#genderFilterPills .pill-choice",
  );
  const studyPills = document.querySelectorAll(
    "#studyFilterPills .pill-choice",
  );
  const nonSmokerToggle = document.getElementById("nonSmokerToggle");
  const verifiedToggle = document.getElementById("verifiedStudentToggle");
  const applyFiltersBtn = document.getElementById("applyDiscoverFilters");
  const resetFiltersBtn = document.getElementById("resetDiscoverFilters");
  const restartDeckBtn = document.getElementById("reloadDeckBtn");
  let selectedGender = "Any";
  let selectedStudyHabits = [];

  function updateCompatibilityPanel(profile) {
    if (!compatOverallText || !compatBars) return;

    if (!profile) {
      compatOverallText.textContent = "No active profile";
      compatBars.innerHTML = "";
      return;
    }

    compatOverallText.textContent = profile.score + "% overall compatibility";
    compatBars.innerHTML = Object.entries(profile.compatibility)
      .map(function ([label, pct]) {
        return `
                <div class="side-compat-item">
                    <div class="side-compat-top">
                        <strong>${label}</strong>
                        <span>${pct}%</span>
                    </div>
                    <div class="side-compat-track">
                        <div class="side-compat-fill" style="width: ${pct}%;"></div>
                    </div>
                </div>
            `;
      })
      .join("");
  }

  function renderDeck() {
    if (!swipeDeck) return;
    swipeDeck.innerHTML = "";

    if (deckProfiles.length === 0) {
      swipeDeck.hidden = true;
      if (deckEmptyState) deckEmptyState.hidden = false;
      if (swipeActions) swipeActions.hidden = true;
      updateCompatibilityPanel(null);
      return;
    }

    swipeDeck.hidden = false;
    if (deckEmptyState) deckEmptyState.hidden = true;
    if (swipeActions) swipeActions.hidden = false;

    // Render top 2 cards stacked
    const visible = deckProfiles.slice(0, 2).reverse();
    visible.forEach(function (profile, idx) {
      const isTop = idx === visible.length - 1;
      const card = document.createElement("article");
      card.className = "swipe-card";
      card.dataset.id = profile.id;

      if (!isTop) {
        card.style.transform = "scale(0.96) translateY(12px)";
        card.style.opacity = "0.75";
        card.style.zIndex = "1";
      } else {
        card.style.zIndex = "2";
      }

      card.innerHTML = `
                <div class="swipe-card-photo">
                    <img src="${profile.photo}" alt="${profile.name}">
                    <span class="swipe-stamp swipe-stamp-nope">NOPE</span>
                    <span class="swipe-stamp swipe-stamp-like">LIKE</span>
                </div>
                <div class="swipe-card-info">
                    <div class="swipe-name-row">
                        <div class="swipe-name-left">
                            <h3>${profile.name}, ${profile.age}</h3>
                            <span class="swipe-match-pill">${profile.score}% match</span>
                        </div>
                        ${profile.verified ? '<span class="verified-check" title="Verified student">V</span>' : ""}
                    </div>
                    <p class="swipe-course">${profile.university} &middot; ${profile.course}</p>
                    <p class="swipe-meta">KSh ${profile.budget.toLocaleString()}/mo &middot; ${profile.location}</p>
                    <div class="swipe-tags">
                        ${profile.tags.map((t) => `<span>${t}</span>`).join("")}
                    </div>
                </div>
            `;

      if (isTop) attachDragHandlers(card, profile);
      swipeDeck.appendChild(card);
    });

    updateCompatibilityPanel(deckProfiles[0]);
  }

  function attachDragHandlers(card, profile) {
    let startX = 0;
    let currentX = 0;
    let isDragging = false;
    const nopeStamp = card.querySelector(".swipe-stamp-nope");
    const likeStamp = card.querySelector(".swipe-stamp-like");

    function onPointerDown(e) {
      isDragging = true;
      startX = e.clientX;
      card.classList.add("dragging");
      card.setPointerCapture(e.pointerId);
    }

    function onPointerMove(e) {
      if (!isDragging) return;
      currentX = e.clientX - startX;
      const rotate = currentX * 0.06;
      card.style.transform = `translateX(${currentX}px) rotate(${rotate}deg)`;

      const opacity = Math.min(Math.abs(currentX) / 90, 1);
      if (currentX > 0) {
        likeStamp.style.opacity = opacity;
        nopeStamp.style.opacity = 0;
      } else {
        nopeStamp.style.opacity = opacity;
        likeStamp.style.opacity = 0;
      }
    }

    function onPointerUp() {
      if (!isDragging) return;
      isDragging = false;
      card.classList.remove("dragging");

      if (currentX > 110) {
        completeSwipe("right", card, profile);
      } else if (currentX < -110) {
        completeSwipe("left", card, profile);
      } else {
        card.style.transform = "";
        likeStamp.style.opacity = 0;
        nopeStamp.style.opacity = 0;
      }
      currentX = 0;
    }

    card.addEventListener("pointerdown", onPointerDown);
    card.addEventListener("pointermove", onPointerMove);
    card.addEventListener("pointerup", onPointerUp);
    card.addEventListener("pointercancel", onPointerUp);
  }

  function completeSwipe(direction, cardEl, profile) {
    const moveX = direction === "right" ? 520 : -520;
    const rotate = direction === "right" ? 20 : -20;

    if (cardEl) {
      cardEl.style.transform = `translateX(${moveX}px) rotate(${rotate}deg)`;
      cardEl.style.opacity = "0";
    }

    swipeHistory.push(profile);

    setTimeout(function () {
      deckProfiles.shift();
      renderDeck();

      if (direction === "right" && profile.likesYou) {
        openMatchModal(profile);
      }
    }, 250);
  }

  function triggerButtonSwipe(direction) {
    if (deckProfiles.length === 0) return;
    const topCard = swipeDeck.querySelector(".swipe-card:last-child");
    const topProfile = deckProfiles[0];
    if (!topCard || !topProfile) return;

    const stamp = topCard.querySelector(
      direction === "right" ? ".swipe-stamp-like" : ".swipe-stamp-nope",
    );
    if (stamp) stamp.style.opacity = 1;
    completeSwipe(direction, topCard, topProfile);
  }

  function undoLastSwipe() {
    if (swipeHistory.length === 0) return;
    const previous = swipeHistory.pop();
    deckProfiles.unshift(previous);
    renderDeck();
  }

  // Buttons
  const btnUndo = document.getElementById("btnUndo");
  const btnPass = document.getElementById("btnPass");
  const btnInfo = document.getElementById("btnInfo");
  const btnLike = document.getElementById("btnLike");

  if (btnUndo) btnUndo.addEventListener("click", undoLastSwipe);
  if (btnPass)
    btnPass.addEventListener("click", () => triggerButtonSwipe("left"));
  if (btnLike)
    btnLike.addEventListener("click", () => triggerButtonSwipe("right"));
  if (btnInfo)
    btnInfo.addEventListener("click", () => {
      if (deckProfiles[0]) openDiscoverProfileModal(deckProfiles[0]);
    });

  // Keyboard shortcuts
  document.addEventListener("keydown", function (e) {
    if (!discoverPage) return;
    if (!matchModal.hidden || !profileModal.hidden) return;
    if (
      ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName)
    )
      return;

    if (e.key === "ArrowLeft") triggerButtonSwipe("left");
    if (e.key === "ArrowRight") triggerButtonSwipe("right");
    if (e.key === "ArrowUp" && deckProfiles[0])
      openDiscoverProfileModal(deckProfiles[0]);
  });

  // Profile Detail Modal
  const profileModal = document.getElementById("discoverProfileModal");
  const dModalCloseBtn = document.getElementById("dModalCloseBtn");
  const dModalPassBtn = document.getElementById("dModalPassBtn");
  const dModalLikeBtn = document.getElementById("dModalLikeBtn");
  const dModalReportBtn = document.getElementById("dModalReportBtn");

  function openDiscoverProfileModal(profile) {
    if (!profileModal) return;
    document.getElementById("dModalPhoto").src = profile.photo;
    document.getElementById("dModalScore").textContent =
      profile.score + "% match";
    document.getElementById("dModalName").textContent =
      `${profile.name}, ${profile.age}`;
    document.getElementById("dModalMeta").textContent =
      `${profile.university} · ${profile.course}`;
    document.getElementById("dModalBio").textContent = profile.bio;

    document.getElementById("dModalLifestyle").innerHTML = `
            <div class="lifestyle-item"><span>Budget</span><strong>KSh ${profile.budget.toLocaleString()}/mo</strong></div>
            <div class="lifestyle-item"><span>Location</span><strong>${profile.location}</strong></div>
            <div class="lifestyle-item"><span>Sleep</span><strong>${profile.sleep}</strong></div>
            <div class="lifestyle-item"><span>Guests</span><strong>${profile.guests}</strong></div>
            <div class="lifestyle-item"><span>Smoking</span><strong>${profile.smoking}</strong></div>
            <div class="lifestyle-item"><span>Pets</span><strong>${profile.pets}</strong></div>
        `;

    document.getElementById("dModalBars").innerHTML = Object.entries(
      profile.compatibility,
    )
      .map(function ([label, pct]) {
        return `
                <div class="compat-bar-row">
                    <span class="compat-bar-label">${label}</span>
                    <div class="compat-bar-track"><div class="compat-bar-fill" style="width: ${pct}%;"></div></div>
                    <span class="compat-bar-pct">${pct}%</span>
                </div>
            `;
      })
      .join("");

    profileModal.hidden = false;
    profileModal.setAttribute("aria-hidden", "false");
  }

  function closeDiscoverProfileModal() {
    if (!profileModal) return;
    profileModal.hidden = true;
    profileModal.setAttribute("aria-hidden", "true");
  }

  if (dModalCloseBtn)
    dModalCloseBtn.addEventListener("click", closeDiscoverProfileModal);
  if (profileModal) {
    profileModal.addEventListener("click", function (e) {
      if (e.target === profileModal) closeDiscoverProfileModal();
    });
  }
  if (dModalPassBtn)
    dModalPassBtn.addEventListener("click", function () {
      closeDiscoverProfileModal();
      triggerButtonSwipe("left");
    });
  if (dModalLikeBtn)
    dModalLikeBtn.addEventListener("click", function () {
      closeDiscoverProfileModal();
      triggerButtonSwipe("right");
    });
  if (dModalReportBtn)
    dModalReportBtn.addEventListener("click", function () {
      alert("Thank you. Our Kejani safety team will review this profile.");
    });

  // It's a Match! Modal
  const matchModal = document.getElementById("matchModal");
  const matchKeepSwipingBtn = document.getElementById("matchKeepSwipingBtn");

  function openMatchModal(profile) {
    if (!matchModal) return;
    document.getElementById("matchModalSubtitle").textContent =
      `You and ${profile.name} liked each other.`;
    document.getElementById("matchModalPhoto").src = profile.photo;
    document.getElementById("matchSendMsgBtn").href =
      `messages.html?match=${profile.id}`;
    matchModal.hidden = false;
    matchModal.setAttribute("aria-hidden", "false");
  }

  function closeMatchModal() {
    if (!matchModal) return;
    matchModal.hidden = true;
    matchModal.setAttribute("aria-hidden", "true");
  }

  if (matchKeepSwipingBtn)
    matchKeepSwipingBtn.addEventListener("click", closeMatchModal);
  if (matchModal) {
    matchModal.addEventListener("click", function (e) {
      if (e.target === matchModal) closeMatchModal();
    });
  }

  // Filter Interactions
  if (budgetRange) {
    budgetRange.addEventListener("input", function () {
      if (budgetValue) {
        budgetValue.textContent =
          "KSh " + parseInt(budgetRange.value, 10).toLocaleString();
      }
    });
  }

  genderPills.forEach(function (pill) {
    pill.addEventListener("click", function () {
      genderPills.forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      selectedGender = pill.dataset.value;
    });
  });

  studyPills.forEach(function (pill) {
    pill.addEventListener("click", function () {
      pill.classList.toggle("active");
      const val = pill.dataset.value;
      if (selectedStudyHabits.includes(val)) {
        selectedStudyHabits = selectedStudyHabits.filter((v) => v !== val);
      } else {
        selectedStudyHabits.push(val);
      }
    });
  });

  function applyFilters() {
    deckProfiles = getFilteredProfiles();
    swipeHistory = [];
    renderDeck();
  }

  function resetFilters() {
    if (locationFilter) locationFilter.value = "";
    if (budgetRange) {
      budgetRange.value = 10000;
      if (budgetValue) budgetValue.textContent = "KSh 10,000";
    }
    selectedGender = "Any";
    genderPills.forEach((p) =>
      p.classList.toggle("active", p.dataset.value === "Any"),
    );
    selectedStudyHabits = [];
    studyPills.forEach((p) => p.classList.remove("active"));
    if (nonSmokerToggle) nonSmokerToggle.checked = false;
    if (verifiedToggle) verifiedToggle.checked = false;
    deckProfiles =
      activeTab === "liked-you"
        ? allProfiles.filter((p) => p.likesYou)
        : [...allProfiles];
    swipeHistory = [];
    renderDeck();
  }

  if (applyFiltersBtn) applyFiltersBtn.addEventListener("click", applyFilters);
  if (resetFiltersBtn) resetFiltersBtn.addEventListener("click", resetFilters);
  if (restartDeckBtn) restartDeckBtn.addEventListener("click", resetFilters);

  // Initial render
  updateLikedYouBadge();
  renderDeck();
});

/* =========================================
   KEJANI MY PROFILE PAGE JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", function () {
  const profilePage = document.querySelector(".profile-page");
  if (!profilePage) return;

  // Mobile nav toggle
  const mobileMenuToggle = document.getElementById("mobileMenuToggle");
  const dashboardNav = document.getElementById("dashboardNav");
  if (mobileMenuToggle && dashboardNav) {
    mobileMenuToggle.addEventListener("click", function () {
      dashboardNav.classList.toggle("open");
    });
  }

  // Sample user profile & preferences state (later loaded from Django + MySQL)

  const userState = {
    fullName: "",
    university: "",
    course: "",
    year: "",
    bio: "",
    preferences: {
      location: "",
      budget: 0,
      cleanliness: "",
      noise: "",
      study: "",
      sleep: "",
      smoking: "",
      guests: "",
      pets: "",
    },
  };

  let postedListings = [];

  // Render Profile Header
  function renderProfile() {
    const nameEl = document.getElementById("profileFullName");
    const academicEl = document.getElementById("profileAcademic");
    const bioEl = document.getElementById("profileBio");
    const avatarEl = document.getElementById("profileAvatarInitial");
    const statBudgetEl = document.getElementById("statBudgetDisplay");

    if (nameEl) nameEl.textContent = userState.fullName;
    if (academicEl)
      academicEl.textContent = `${userState.university} · ${userState.course}, ${userState.year}`;
    if (bioEl) bioEl.textContent = userState.bio;
    if (avatarEl)
      avatarEl.textContent = userState.fullName.charAt(0).toUpperCase();
    if (statBudgetEl)
      statBudgetEl.textContent =
        "KSh " + userState.preferences.budget.toLocaleString();
  }

  // Render Preferences Grid

  function renderPreferences() {
    const grid = document.getElementById("preferencesGrid");
    if (!grid) return;

    const p = userState.preferences;

    const displayValue = (value) =>
      value === "" || value === null || value === undefined
        ? "Not provided"
        : value;

    const budgetDisplay =
      p.budget > 0 ? "KSh " + p.budget.toLocaleString() : "Not provided";

    const items = [
      ["Preferred location", displayValue(p.location)],
      ["Maximum monthly budget", budgetDisplay],
      ["Cleanliness", displayValue(p.cleanliness)],
      ["Noise level", displayValue(p.noise)],
      ["Study habits", displayValue(p.study)],
      ["Sleep schedule", displayValue(p.sleep)],
      ["Smoking", displayValue(p.smoking)],
      ["Guests", displayValue(p.guests)],
      ["Pets", displayValue(p.pets)],
    ];

    grid.innerHTML = items
      .map(function ([label, value]) {
        return `
                <div class="pref-card">
                    <span>${label}</span>
                    <strong>${value}</strong>
                </div>
        `;
      })
      .join("");
  }

  async function loadProfileData() {
    const token =
      localStorage.getItem("kejaniToken") ||
      sessionStorage.getItem("kejaniToken");

    if (!token) return;

    try {
      const headers = {
        Authorization: `Token ${token}`,
      };

      const [profileResponse, preferencesResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/profile/`, { headers }),
        fetch(`${API_BASE_URL}/preferences/`, { headers }),
      ]);

      if (!profileResponse.ok || !preferencesResponse.ok) {
        throw new Error("Could not load profile information.");
      }

      const student = await profileResponse.json();
      const profile = student.profile || {};
      const preferences = await preferencesResponse.json();

      // Update profile verification status
      const statusEl = document.getElementById("profileStatusDisplay");

      if (statusEl) {
        const statusMessages = {
          approved: "Verified",
          pending: "Pending review",
          rejected: "Verification rejected",
        };

        statusEl.textContent =
          statusMessages[student.verification_status] || "Not submitted";
      }

      // Load personal information
      userState.fullName =
        `${student.first_name || ""} ${student.last_name || ""}`.trim();

      userState.university = profile.university || "Kenyatta University";
      userState.course = profile.course || "Course not provided";

      userState.year = profile.year_of_study
        ? `${profile.year_of_study}${["st", "nd", "rd"][profile.year_of_study - 1] || "th"} year`
        : "Year not provided";

      userState.bio = profile.bio || "No bio added yet.";

      // Load roommate preferences
      userState.preferences = {
        location: preferences.preferred_location || "",
        budget: parseFloat(preferences.budget_max) || 0,
        cleanliness: preferences.cleanliness_level
          ? `Level ${preferences.cleanliness_level}`
          : "",
        noise: preferences.noise_level || "",
        study: preferences.study_habits || "",
        sleep: preferences.sleep_schedule || "",
        smoking:
          preferences.smoking_allowed === null
            ? ""
            : preferences.smoking_allowed
              ? "Allowed"
              : "Not allowed",
        guests:
          preferences.guests_allowed === null
            ? ""
            : preferences.guests_allowed
              ? "Allowed"
              : "Not allowed",
        pets:
          preferences.pets_allowed === null
            ? ""
            : preferences.pets_allowed
              ? "Allowed"
              : "Not allowed",
      };

      // Display the loaded information
      renderProfile();
      renderPreferences();
    } catch (error) {
      console.error("Profile data loading error:", error);
    }
  }

  // Render Posted Listings
  function renderPostedListings() {
    const listEl = document.getElementById("myListingsList");
    const emptyEl = document.getElementById("myListingsEmpty");
    const countEl = document.getElementById("postedListingsCount");
    const tabCountEl = document.getElementById("tabListingsCount");

    if (countEl) countEl.textContent = postedListings.length;
    if (tabCountEl) tabCountEl.textContent = postedListings.length;

    if (!listEl) return;

    if (postedListings.length === 0) {
      listEl.innerHTML = "";
      if (emptyEl) emptyEl.hidden = false;
      return;
    }

    if (emptyEl) emptyEl.hidden = true;

    listEl.innerHTML = postedListings
      .map(function (item) {
        const statusClass =
          item.status === "Active" ? "status-active" : "status-pending";

        return `
                <article class="my-listing-row">
                    <div class="my-listing-thumb">
                        <img src="${item.photo}" alt="${item.title}">
                    </div>
                    <div class="my-listing-details">
                        <h3>
                            ${item.title}
                            <span class="listing-status-badge ${statusClass}">${item.status}</span>
                        </h3>
                        <p class="my-listing-meta">${item.type} &middot; ${item.location}</p>
                        <p class="my-listing-price">KSh ${item.rent.toLocaleString()} / month</p>
                    </div>
                    <div class="my-listing-actions">
                        <button type="button" class="btn-row-action toggle-status-btn" data-id="${item.id}">
                            ${item.status === "Inactive" ? "Mark active" : "Mark inactive"}
                        </button>
                        <button type="button" class="btn-row-delete delete-listing-btn" data-id="${item.id}">
                            Delete
                        </button>
                    </div>
                </article>
            `;
      })
      .join("");

    listEl.querySelectorAll(".toggle-status-btn").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        const id = btn.dataset.id;

        const listing = postedListings.find((l) => l.id == id);

        if (!listing) return;

        const newStatus = listing.status !== "Active";

        try {
          const response = await fetch(`${API_BASE_URL}/listings/${id}/`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Token ${sessionStorage.getItem("kejaniToken")}`,
            },
            body: JSON.stringify({
              is_active: newStatus,
            }),
          });

          if (!response.ok) {
            throw new Error("Could not update listing status.");
          }

          await loadMyListings();
        } catch (error) {
          console.error("Error updating listing:", error);
          alert("Could not update listing status. Please try again.");
        }
      });
    });

    listEl.querySelectorAll(".delete-listing-btn").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        const id = btn.dataset.id;

        const listing = postedListings.find((l) => l.id == id);

        if (!listing) return;

        if (!confirm(`Are you sure you want to delete "${listing.title}"?`)) {
          return;
        }

        try {
          const response = await fetch(`${API_BASE_URL}/listings/${id}/`, {
            method: "DELETE",
            headers: {
              Authorization: `Token ${sessionStorage.getItem("kejaniToken")}`,
            },
          });

          if (!response.ok) {
            throw new Error("Could not delete listing.");
          }

          await loadMyListings();
        } catch (error) {
          console.error("Error deleting listing:", error);
          alert("Could not delete listing. Please try again.");
        }
      });
    });
  }

  async function loadMyListings() {
    try {
      const response = await fetch(`${API_BASE_URL}/listings/my/`, {
        headers: {
          Authorization: `Token ${sessionStorage.getItem("kejaniToken")}`,
        },
      });

      if (!response.ok) {
        throw new Error("Could not load your listings.");
      }

      const data = await response.json();

      postedListings = data.map(function (item) {
        return {
          id: item.id,
          title: item.title,
          location: item.location,
          type: item.property_type.replaceAll("_", " "),
          rent: Number(item.rent_per_person),
          status: item.status.charAt(0).toUpperCase() + item.status.slice(1),
          photo:
            "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600",
        };
      });

      renderPostedListings();
    } catch (error) {
      console.error("Error loading room listings:", error);
    }
  }

  // Tabs switching
  const tabs = document.querySelectorAll(".profile-tab");
  const panels = document.querySelectorAll(".profile-tab-panel");

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      const targetId = tab.dataset.tab;
      tabs.forEach((t) => {
        t.classList.remove("active");
        t.setAttribute("aria-selected", "false");
      });
      panels.forEach((p) => {
        p.hidden = true;
        p.classList.remove("active");
      });

      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");
      const targetPanel = document.getElementById(targetId);
      if (targetPanel) {
        targetPanel.hidden = false;
        targetPanel.classList.add("active");
      }
    });
  });

  // Helper for modal open/close
  function bindModal(modalId, openBtnIds, closeBtnIds) {
    const modal = document.getElementById(modalId);
    if (!modal) return { open: () => {}, close: () => {} };

    function open() {
      modal.hidden = false;
      modal.setAttribute("aria-hidden", "false");
    }

    function close() {
      modal.hidden = true;
      modal.setAttribute("aria-hidden", "true");
    }

    openBtnIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", open);
    });

    closeBtnIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", close);
    });

    modal.addEventListener("click", function (e) {
      if (e.target === modal) close();
    });

    return { open, close };
  }

  // Edit Profile Modal
  const editProfileModal = bindModal(
    "editProfileModal",
    ["openEditProfileBtn"],
    ["closeEditProfileBtn", "cancelEditProfileBtn"],
  );

  const openEditProfileBtn = document.getElementById("openEditProfileBtn");
  if (openEditProfileBtn) {
    openEditProfileBtn.addEventListener("click", function () {
      document.getElementById("inputFullName").value = userState.fullName;
      document.getElementById("inputYear").value = userState.year;
      document.getElementById("inputCourse").value = userState.course;
      document.getElementById("inputBio").value = userState.bio;
    });
  }

  const editProfileForm = document.getElementById("editProfileForm");

  if (editProfileForm) {
    editProfileForm.addEventListener("submit", async function (e) {
      e.preventDefault();

      // Get the authentication token
      const token =
        localStorage.getItem("kejaniToken") ||
        sessionStorage.getItem("kejaniToken");

      if (!token) {
        alert("Please log in again.");
        return;
      }

      // Get values from the form
      const fullName = document.getElementById("inputFullName").value.trim();
      const nameParts = fullName.split(/\s+/);

      const firstName = nameParts.shift();
      const lastName = nameParts.join(" ");

      const course = document.getElementById("inputCourse").value.trim();
      const yearValue = document.getElementById("inputYear").value;
      const bio = document.getElementById("inputBio").value.trim();

      if (!fullName) {
        alert("Please enter your full name.");
        return;
      }

      // Convert "2nd year" into the number 2
      const yearOfStudy = parseInt(yearValue, 10);

      const updatedData = {
        first_name: firstName,
        last_name: lastName,
        profile: {
          course: course,
          year_of_study: Number.isNaN(yearOfStudy) ? null : yearOfStudy,
          bio: bio,
        },
      };

      try {
        const response = await fetch(`${API_BASE_URL}/profile/`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Token ${token}`,
          },
          body: JSON.stringify(updatedData),
        });

        const data = await response.json();

        if (!response.ok) {
          console.error("Profile update error:", data);
          alert("Could not update your profile. Please check your details.");
          return;
        }

        // Update the frontend state
        userState.fullName = fullName;
        userState.course = course;
        userState.year = yearValue;
        userState.bio = bio;

        renderProfile();

        // Refresh the navigation profile information
        await loadLoggedInStudent();

        editProfileModal.close();

        alert("Your profile has been updated successfully!");
      } catch (error) {
        console.error("Profile update error:", error);
        alert("Something went wrong while updating your profile.");
      }
    });
  }

  // Edit Preferences Modal
  const editPrefsModal = bindModal(
    "editPrefsModal",
    ["openEditPrefsBtn"],
    ["closeEditPrefsBtn", "cancelEditPrefsBtn"],
  );

  const openEditPrefsBtn = document.getElementById("openEditPrefsBtn");

  if (openEditPrefsBtn) {
    openEditPrefsBtn.addEventListener("click", function () {
      const p = userState.preferences;

      document.getElementById("prefLocation").value = p.location;
      document.getElementById("prefBudget").value = p.budget || "";

      // Cleanliness is stored as a number from 1 to 5
      document.getElementById("prefCleanliness").value = p.cleanliness
        ? String(p.cleanliness).replace("Level ", "")
        : "3";

      // These values must match the Django model choices
      document.getElementById("prefNoise").value = p.noise || "moderate";

      document.getElementById("prefStudy").value = p.study || "Flexible";

      document.getElementById("prefSleep").value = p.sleep || "flexible";

      // Convert the displayed values back to true/false/empty
      document.getElementById("prefSmoking").value =
        p.smoking === "Allowed" ? "true" : "false";

      document.getElementById("prefGuests").value =
        p.guests === "Allowed" ? "true" : "false";

      document.getElementById("prefPets").value =
        p.pets === "Allowed" ? "true" : p.pets === "Not allowed" ? "false" : "";
    });
  }

  const editPrefsForm = document.getElementById("editPrefsForm");

  if (editPrefsForm) {
    editPrefsForm.addEventListener("submit", async function (e) {
      e.preventDefault();

      const token =
        localStorage.getItem("kejaniToken") ||
        sessionStorage.getItem("kejaniToken");

      if (!token) {
        alert("Please log in again.");
        return;
      }

      // Collect the values from the form
      const budget = Number(document.getElementById("prefBudget").value);

      const updatedPreferences = {
        preferred_location: document.getElementById("prefLocation").value,
        budget_max: budget,
        cleanliness_level: Number(
          document.getElementById("prefCleanliness").value,
        ),
        noise_level: document.getElementById("prefNoise").value,
        study_habits: document.getElementById("prefStudy").value,
        sleep_schedule: document.getElementById("prefSleep").value,
        smoking_allowed:
          document.getElementById("prefSmoking").value === "true",
        guests_allowed: document.getElementById("prefGuests").value === "true",
        pets_allowed:
          document.getElementById("prefPets").value === ""
            ? null
            : document.getElementById("prefPets").value === "true",
      };

      if (!Number.isFinite(budget) || budget < 0) {
        alert("Please enter a valid budget.");
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/preferences/`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Token ${token}`,
          },
          body: JSON.stringify(updatedPreferences),
        });

        const data = await response.json();

        if (!response.ok) {
          console.error("Preferences update error:", data);
          alert(
            "Could not update your preferences. Please check your details.",
          );
          return;
        }

        // Reload the saved preferences from Django
        await loadProfileData();

        editPrefsModal.close();

        alert("Your preferences have been updated successfully!");
      } catch (error) {
        console.error("Preferences update error:", error);
        alert("Something went wrong while updating your preferences.");
      }
    });
  }

  // New Listing Modal
  const newListingModal = bindModal(
    "newListingModal",
    ["openNewListingBtn", "emptyPostListingBtn"],
    ["closeNewListingBtn", "cancelNewListingBtn"],
  );

  const newListingForm = document.getElementById("newListingForm");
  if (newListingForm) {
    newListingForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const newItem = {
        id: Date.now(),
        title: document.getElementById("newListingTitle").value.trim(),
        location: document.getElementById("newListingLocation").value,
        type: document.getElementById("newListingType").value,
        rent:
          parseInt(document.getElementById("newListingRent").value, 10) || 0,
        status: document.getElementById("newListingStatus").value,
        photo:
          "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600",
      };
      postedListings.unshift(newItem);
      newListingForm.reset();
      renderPostedListings();
      newListingModal.close();
    });
  }

  // Initial render
  loadProfileData();
  loadMyListings();
});

/* =========================================
   KEJANI MESSAGES PAGE JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", function () {
  const messagesPage = document.querySelector(".messages-page");
  if (!messagesPage) return;

  // Mobile nav toggle
  const mobileMenuToggle = document.getElementById("mobileMenuToggle");
  const dashboardNav = document.getElementById("dashboardNav");
  if (mobileMenuToggle && dashboardNav) {
    mobileMenuToggle.addEventListener("click", function () {
      dashboardNav.classList.toggle("open");
    });
  }

  // Sample conversations (to be replaced by Django + MySQL API)
  const conversations = [
    {
      id: "match-1",
      type: "match",
      matchId: 1,
      name: "Amina",
      badge: "87% match",
      meta: "Kenyatta University · BSc IT, Year 3",
      contextUrl: "matches.html",
      photo:
        "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=300",
      unread: 2,
      lastTime: "10:42 AM",
      messages: [
        {
          sender: "them",
          text: "Hi Nicole, glad we matched on Kejani!",
          time: "10:38 AM",
        },
        {
          sender: "me",
          text: "Hi Amina! Are you still looking around Githurai or Roysambu?",
          time: "10:40 AM",
        },
        {
          sender: "them",
          text: "Yes, I saw two clean shared apartments near the bypass. Want to check them out this weekend?",
          time: "10:42 AM",
        },
      ],
    },
    {
      id: "match-2",
      type: "match",
      matchId: 2,
      name: "Faith",
      badge: "92% match",
      meta: "Kenyatta University · BSc CS, Year 4",
      contextUrl: "matches.html",
      photo:
        "https://images.unsplash.com/photo-1523824921871-d6f1a15151f1?w=300",
      unread: 0,
      lastTime: "Yesterday",
      messages: [
        {
          sender: "me",
          text: "Hey Faith! Looks like we have very similar study schedules.",
          time: "Yesterday",
        },
        {
          sender: "them",
          text: "Definitely. Are you planning to move in before the new semester starts?",
          time: "Yesterday",
        },
      ],
    },
    {
      id: "listing-2",
      type: "listing",
      listingId: 2,
      name: "Bright Modern Bedsitter",
      badge: "Listing inquiry",
      meta: "Kahawa Wendani · KSh 8,500 / month",
      contextUrl: "listings.html",
      photo:
        "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=300",
      unread: 0,
      lastTime: "Mon",
      messages: [
        {
          sender: "me",
          text: "Hello, is the Kahawa Wendani bedsitter still available for viewing?",
          time: "Mon",
        },
        {
          sender: "them",
          text: "Yes, it is still available. Viewing hours are 9 AM to 5 PM Monday through Saturday.",
          time: "Mon",
        },
      ],
    },
  ];

  const wrapper = document.getElementById("messagesWrapper");
  const listEl = document.getElementById("conversationsList");
  const searchInput = document.getElementById("conversationSearch");
  const filterPills = document.querySelectorAll(
    "#conversationFilters .filter-pill",
  );
  const unreadTotalBadge = document.getElementById("unreadTotalBadge");

  const chatHeaderPhoto = document.getElementById("chatHeaderPhoto");
  const chatHeaderName = document.getElementById("chatHeaderName");
  const chatHeaderBadge = document.getElementById("chatHeaderBadge");
  const chatHeaderMeta = document.getElementById("chatHeaderMeta");
  const chatContextLink = document.getElementById("chatContextLink");
  const chatMessagesEl = document.getElementById("chatMessages");
  const chatComposer = document.getElementById("chatComposer");
  const chatMessageInput = document.getElementById("chatMessageInput");
  const chatBackBtn = document.getElementById("chatBackBtn");

  let activeTypeFilter = "all";
  let activeConversationId = conversations[0].id;

  // Check URL query parameters (?match= or ?listing=)
  const params = new URLSearchParams(window.location.search);
  const matchParam = params.get("match");
  const listingParam = params.get("listing");
  if (matchParam) {
    const found = conversations.find(
      (c) => c.type === "match" && String(c.matchId) === matchParam,
    );
    if (found) activeConversationId = found.id;
  } else if (listingParam) {
    const found = conversations.find(
      (c) => c.type === "listing" && String(c.listingId) === listingParam,
    );
    if (found) activeConversationId = found.id;
  }

  function updateUnreadTotal() {
    const total = conversations.reduce((sum, c) => sum + c.unread, 0);
    if (unreadTotalBadge) {
      unreadTotalBadge.textContent =
        total === 0 ? "All caught up" : total + " unread";
    }
  }

  function renderConversations() {
    if (!listEl) return;
    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";

    const filtered = conversations.filter(function (c) {
      const matchesType =
        activeTypeFilter === "all" || c.type === activeTypeFilter;
      const lastMsg = c.messages[c.messages.length - 1]?.text || "";
      const matchesQuery =
        !query ||
        c.name.toLowerCase().includes(query) ||
        c.meta.toLowerCase().includes(query) ||
        lastMsg.toLowerCase().includes(query);
      return matchesType && matchesQuery;
    });

    if (filtered.length === 0) {
      listEl.innerHTML =
        '<p class="conversations-empty">No conversations found.</p>';
      return;
    }

    listEl.innerHTML = filtered
      .map(function (c) {
        const lastMsg = c.messages[c.messages.length - 1];
        const isActive = c.id === activeConversationId;
        return `
                <button type="button" class="conversation-item ${isActive ? "active" : ""}" data-id="${c.id}">
                    <div class="conv-avatar">
                        <img src="${c.photo}" alt="${c.name}">
                    </div>
                    <div class="conv-body">
                        <div class="conv-top-row">
                            <strong>${c.name}</strong>
                            <span class="conv-time">${c.lastTime}</span>
                        </div>
                        <div class="conv-bottom-row">
                            <span class="conv-preview">${lastMsg ? lastMsg.text : ""}</span>
                            ${c.unread > 0 ? `<span class="conv-unread-count">${c.unread}</span>` : ""}
                        </div>
                    </div>
                </button>
            `;
      })
      .join("");

    listEl.querySelectorAll(".conversation-item").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeConversationId = btn.dataset.id;
        const conv = conversations.find((c) => c.id === activeConversationId);
        if (conv) conv.unread = 0;
        if (wrapper) wrapper.classList.add("mobile-chat-open");
        updateUnreadTotal();
        renderConversations();
        renderActiveChat();
      });
    });
  }

  function renderActiveChat() {
    const conv = conversations.find((c) => c.id === activeConversationId);
    if (!conv || !chatMessagesEl) return;

    if (chatHeaderPhoto) {
      chatHeaderPhoto.src = conv.photo;
      chatHeaderPhoto.alt = conv.name;
    }
    if (chatHeaderName) chatHeaderName.textContent = conv.name;
    if (chatHeaderBadge) chatHeaderBadge.textContent = conv.badge;
    if (chatHeaderMeta) chatHeaderMeta.textContent = conv.meta;
    if (chatContextLink) chatContextLink.href = conv.contextUrl;

    chatMessagesEl.innerHTML = conv.messages
      .map(function (msg) {
        const cls = msg.sender === "me" ? "message-sent" : "message-received";
        return `
                <div class="message-bubble ${cls}">
                    <p>${msg.text}</p>
                    <span class="message-time">${msg.time}</span>
                </div>
            `;
      })
      .join("");

    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
  }

  if (chatComposer) {
    chatComposer.addEventListener("submit", function (e) {
      e.preventDefault();
      const text = chatMessageInput ? chatMessageInput.value.trim() : "";
      if (!text) return;

      const conv = conversations.find((c) => c.id === activeConversationId);
      if (!conv) return;

      const now = new Date();
      const timeLabel = now.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });

      conv.messages.push({ sender: "me", text: text, time: timeLabel });
      conv.lastTime = "Just now";
      chatMessageInput.value = "";

      renderActiveChat();
      renderConversations();
    });
  }

  if (chatBackBtn && wrapper) {
    chatBackBtn.addEventListener("click", function () {
      wrapper.classList.remove("mobile-chat-open");
    });
  }

  filterPills.forEach(function (pill) {
    pill.addEventListener("click", function () {
      filterPills.forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      activeTypeFilter = pill.dataset.type;
      renderConversations();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", renderConversations);
  }

  // Initial render
  const initialConv = conversations.find((c) => c.id === activeConversationId);
  if (initialConv && (matchParam || listingParam)) {
    initialConv.unread = 0;
    if (wrapper) wrapper.classList.add("mobile-chat-open");
  }
  updateUnreadTotal();
  renderConversations();
  renderActiveChat();
});

/* =========================================
   KEJANI REPORT USER / LISTING JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", function () {
  const reportPage = document.querySelector(".report-page");
  if (!reportPage) return;

  // Mobile nav toggle
  const mobileMenuToggle = document.getElementById("mobileMenuToggle");
  const dashboardNav = document.getElementById("dashboardNav");
  if (mobileMenuToggle && dashboardNav) {
    mobileMenuToggle.addEventListener("click", function () {
      dashboardNav.classList.toggle("open");
    });
  }

  const userReasons = [
    "Harassment or inappropriate messages",
    "Fake profile or impersonation",
    "Scam or asking for money",
    "Not a Kenyatta University student",
    "Spam or promotional content",
    "Other",
  ];

  const listingReasons = [
    "Suspected scam or fake listing",
    "Misleading photos, rent, or location",
    "Asking for deposit before viewing",
    "Property already occupied or unavailable",
    "Unsafe living conditions",
    "Duplicate listing",
    "Other",
  ];

  const typeButtons = document.querySelectorAll(".report-type-btn");
  const typeInput = document.getElementById("reportTypeInput");
  const targetLabel = document.getElementById("reportTargetLabel");
  const targetInput = document.getElementById("reportTargetInput");
  const reasonSelect = document.getElementById("reportReasonSelect");
  const urgencyPills = document.querySelectorAll("#urgencyPills .filter-pill");
  const urgencyInput = document.getElementById("reportUrgencyInput");
  const detailsInput = document.getElementById("reportDetailsInput");
  const charCount = document.getElementById("charCount");

  const evidenceInput = document.getElementById("reportEvidenceInput");
  const chooseEvidenceBtn = document.getElementById("chooseEvidenceBtn");
  const evidenceFilename = document.getElementById("evidenceFilename");
  const evidenceError = document.getElementById("evidenceError");

  const confirmCheckbox = document.getElementById("reportConfirmCheckbox");
  const reportForm = document.getElementById("reportForm");
  const reportFormSection = document.getElementById("reportFormSection");
  const reportSuccessSection = document.getElementById("reportSuccessSection");
  const reportSummaryBox = document.getElementById("reportSummaryBox");
  const submitAnotherBtn = document.getElementById("submitAnotherBtn");

  function populateReasons(type) {
    if (!reasonSelect) return;
    const reasons = type === "listing" ? listingReasons : userReasons;
    reasonSelect.innerHTML =
      '<option value="">Select a reason...</option>' +
      reasons.map((r) => `<option value="${r}">${r}</option>`).join("");
  }

  function setReportType(type) {
    if (typeInput) typeInput.value = type;
    typeButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.type === type);
    });

    if (targetLabel && targetInput) {
      if (type === "listing") {
        targetLabel.textContent = "Listing title or ID";
        targetInput.placeholder =
          "e.g. Bright Modern Bedsitter, or paste listing link";
      } else {
        targetLabel.textContent = "User's name or profile ID";
        targetInput.placeholder = "e.g. Amina, or paste profile link";
      }
    }
    populateReasons(type);
  }

  typeButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setReportType(btn.dataset.type);
    });
  });

  // Urgency pills
  urgencyPills.forEach(function (pill) {
    pill.addEventListener("click", function () {
      urgencyPills.forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      if (urgencyInput) urgencyInput.value = pill.dataset.urgency;
    });
  });

  // Character counter
  if (detailsInput && charCount) {
    detailsInput.addEventListener("input", function () {
      const max = 1000;
      if (detailsInput.value.length > max) {
        detailsInput.value = detailsInput.value.slice(0, max);
      }
      charCount.textContent = detailsInput.value.length + " / " + max;
    });
  }

  // Evidence file picker
  if (chooseEvidenceBtn && evidenceInput) {
    chooseEvidenceBtn.addEventListener("click", function () {
      evidenceInput.click();
    });

    evidenceInput.addEventListener("change", function () {
      const file = evidenceInput.files[0];
      if (!file) {
        evidenceFilename.textContent = "PNG, JPG, or PDF up to 5 MB";
        evidenceError.hidden = true;
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        evidenceError.hidden = false;
        evidenceInput.value = "";
        evidenceFilename.textContent = "PNG, JPG, or PDF up to 5 MB";
      } else {
        evidenceError.hidden = true;
        evidenceFilename.textContent = file.name;
      }
    });
  }

  // Pre-fill from URL parameters (?type=user&name=Amina or ?type=listing&name=...)
  const params = new URLSearchParams(window.location.search);
  const paramType = params.get("type");
  const paramName = params.get("name");
  setReportType(paramType === "listing" ? "listing" : "user");
  if (paramName && targetInput) {
    targetInput.value = paramName;
  }

  // Form validation & submit
  if (reportForm) {
    reportForm.addEventListener("submit", function (e) {
      e.preventDefault();

      const targetVal = targetInput ? targetInput.value.trim() : "";
      const reasonVal = reasonSelect ? reasonSelect.value : "";
      const detailsVal = detailsInput ? detailsInput.value.trim() : "";
      const confirmed = confirmCheckbox ? confirmCheckbox.checked : false;

      const targetError = document.getElementById("targetError");
      const reasonError = document.getElementById("reasonError");
      const detailsError = document.getElementById("detailsError");
      const confirmError = document.getElementById("confirmError");

      let valid = true;

      if (!targetVal) {
        targetError.hidden = false;
        valid = false;
      } else {
        targetError.hidden = true;
      }

      if (!reasonVal) {
        reasonError.hidden = false;
        valid = false;
      } else {
        reasonError.hidden = true;
      }

      if (detailsVal.length < 20) {
        detailsError.hidden = false;
        valid = false;
      } else {
        detailsError.hidden = true;
      }

      if (!confirmed) {
        confirmError.hidden = false;
        valid = false;
      } else {
        confirmError.hidden = true;
      }

      if (!valid) return;

      const refId = "KJ-" + Math.floor(100000 + Math.random() * 900000);
      const reportTypeLabel =
        typeInput.value === "listing"
          ? "Accommodation listing"
          : "User profile";
      const urgencyLabel =
        urgencyInput.value === "high"
          ? "Urgent / Safety risk"
          : urgencyInput.value === "low"
            ? "Low"
            : "Standard";

      if (reportSummaryBox) {
        reportSummaryBox.innerHTML = `
                    <div class="summary-item"><span>Reference number</span><strong>${refId}</strong></div>
                    <div class="summary-item"><span>Report type</span><strong>${reportTypeLabel}</strong></div>
                    <div class="summary-item"><span>Reported item</span><strong>${targetVal}</strong></div>
                    <div class="summary-item"><span>Reason</span><strong>${reasonVal}</strong></div>
                    <div class="summary-item"><span>Urgency</span><strong>${urgencyLabel}</strong></div>
                    <div class="summary-item"><span>Status</span><strong>Pending review</strong></div>
                `;
      }

      if (reportFormSection) reportFormSection.hidden = true;
      if (reportSuccessSection) reportSuccessSection.hidden = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  if (submitAnotherBtn) {
    submitAnotherBtn.addEventListener("click", function () {
      if (reportForm) reportForm.reset();
      setReportType("user");
      if (charCount) charCount.textContent = "0 / 1000";
      if (evidenceFilename)
        evidenceFilename.textContent = "PNG, JPG, or PDF up to 5 MB";
      if (reportSuccessSection) reportSuccessSection.hidden = true;
      if (reportFormSection) reportFormSection.hidden = false;
    });
  }
});

/* =========================================
   KEJANI POST A ROOM PAGE JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", function () {
  const postRoomPage = document.querySelector(".post-room-page");
  if (!postRoomPage) return;

  // Mobile nav toggle
  const mobileMenuToggle = document.getElementById("mobileMenuToggle");
  const dashboardNav = document.getElementById("dashboardNav");
  if (mobileMenuToggle && dashboardNav) {
    mobileMenuToggle.addEventListener("click", function () {
      dashboardNav.classList.toggle("open");
    });
  }

  // Form elements
  const form = document.getElementById("postRoomForm");
  const layoutEl = document.getElementById("postRoomLayout");
  const successEl = document.getElementById("postRoomSuccess");
  const summaryBox = document.getElementById("postSuccessSummary");
  console.log("SUCCESS ELEMENT CHECK:", {
    formFound: !!form,
    layoutFound: !!layoutEl,
    successFound: !!successEl,
    summaryFound: !!summaryBox,
  });
  const postAnotherBtn = document.getElementById("postAnotherRoomBtn");

  const titleInput = document.getElementById("roomTitle");
  const typeSelect = document.getElementById("roomType");
  const currentOccupantsInput = document.getElementById("roomCurrentOccupants");
  const spacesAvailableInput = document.getElementById("roomSpacesAvailable");
  const locationSelect = document.getElementById("roomLocation");
  const distanceInput = document.getElementById("roomDistance");
  const addressInput = document.getElementById("roomAddress");
  const rentInput = document.getElementById("roomRent");
  const depositInput = document.getElementById("roomDeposit");
  const moveInInput = document.getElementById("roomMoveIn");
  const descInput = document.getElementById("roomDescription");
  const descCount = document.getElementById("roomDescCount");
  const confirmCheckbox = document.getElementById("postConfirmCheckbox");
  const amenityCheckboxes = document.querySelectorAll(
    "#postAmenitiesGrid input[type='checkbox']",
  );

  // Photo upload
  const photosInput = document.getElementById("roomPhotosInput");
  const choosePhotosBtn = document.getElementById("choosePhotosBtn");
  const photoPreviewStrip = document.getElementById("photoPreviewStrip");
  const photosError = document.getElementById("photosError");

  // Live preview elements
  const previewImage = document.getElementById("previewImage");
  const previewTypeBadge = document.getElementById("previewTypeBadge");
  const previewMeta = document.getElementById("previewMeta");
  const previewTitle = document.getElementById("previewTitle");
  const previewAddress = document.getElementById("previewAddress");
  const previewAmenities = document.getElementById("previewAmenities");
  const previewRent = document.getElementById("previewRent");

  const defaultCover =
    "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800";
  let uploadedPhotos = [];

  function updatePreview() {
    const title = titleInput.value.trim() || "Your listing title";
    const type = typeSelect.value;
    const distance = distanceInput.value || "1.0";
    const loc = locationSelect.value;
    const addr = addressInput.value.trim();
    const totalRent = parseFloat(rentInput.value) || 0;
    const currentOccupants = parseInt(currentOccupantsInput.value, 10) || 0;
    const spacesAvailable = parseInt(spacesAvailableInput.value, 10) || 0;

    const totalPeople = currentOccupants + spacesAvailable;

    const rentPerPerson = totalPeople > 0 ? totalRent / totalPeople : totalRent;

    previewTitle.textContent = title;
    previewTypeBadge.textContent = type;
    previewMeta.textContent = `${type} · ${distance} km from KU`;
    previewAddress.textContent = addr ? `${loc}, ${addr}` : loc;
    previewRent.textContent =
      "KSh " + Math.round(rentPerPerson).toLocaleString();

    const selectedAmenities = Array.from(amenityCheckboxes)
      .filter((cb) => cb.checked)
      .map((cb) => cb.value)
      .slice(0, 3);

    previewAmenities.innerHTML = selectedAmenities.length
      ? selectedAmenities.map((a) => `<span>${a}</span>`).join("")
      : "<span>No amenities selected</span>";

    previewImage.src =
      uploadedPhotos.length > 0 ? uploadedPhotos[0].url : defaultCover;
  }

  function renderPhotoStrip() {
    photoPreviewStrip.innerHTML = uploadedPhotos
      .map(function (photo, index) {
        return `
                <div class="photo-thumb-item">
                    <img src="${photo.url}" alt="Uploaded room photo ${index + 1}">
                    <button type="button" class="remove-photo-btn" data-index="${index}" aria-label="Remove photo">X</button>
                </div>
            `;
      })
      .join("");

    photoPreviewStrip
      .querySelectorAll(".remove-photo-btn")
      .forEach(function (btn) {
        btn.addEventListener("click", function () {
          const idx = parseInt(btn.dataset.index, 10);
          uploadedPhotos.splice(idx, 1);
          renderPhotoStrip();
          updatePreview();
        });
      });
  }

  if (choosePhotosBtn && photosInput) {
    choosePhotosBtn.addEventListener("click", function () {
      photosInput.click();
    });

    photosInput.addEventListener("change", function () {
      const files = Array.from(photosInput.files);
      photosError.hidden = true;

      for (const file of files) {
        if (uploadedPhotos.length >= 5) {
          photosError.textContent = "You can upload a maximum of 5 photos.";
          photosError.hidden = false;
          break;
        }
        if (file.size > 5 * 1024 * 1024) {
          photosError.textContent = "Each photo must be smaller than 5 MB.";
          photosError.hidden = false;
          continue;
        }
        uploadedPhotos.push({
          name: file.name,
          url: URL.createObjectURL(file),
          file: file,
        });
      }

      photosInput.value = "";
      renderPhotoStrip();
      updatePreview();
    });
  }

  // Bind live preview updates
  [
    titleInput,
    typeSelect,
    locationSelect,
    distanceInput,
    addressInput,
    rentInput,
    currentOccupantsInput,
    spacesAvailableInput,
  ].forEach((el) => {
    if (el) {
      el.addEventListener("input", updatePreview);
      el.addEventListener("change", updatePreview);
    }
  });
  amenityCheckboxes.forEach((cb) =>
    cb.addEventListener("change", updatePreview),
  );

  if (descInput && descCount) {
    descInput.addEventListener("input", function () {
      descCount.textContent = descInput.value.length + " / 800";
    });
  }

  // Form submit
  if (form) {
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      console.log("POST ROOM FORM SUBMITTED");

      const titleVal = titleInput.value.trim();
      const addrVal = addressInput.value.trim();
      const rentVal = parseFloat(rentInput.value);
      const descVal = descInput.value.trim();
      const confirmed = confirmCheckbox.checked;

      const currentOccupants = parseInt(currentOccupantsInput.value, 10);
      const spacesAvailable = parseInt(spacesAvailableInput.value, 10);
      const distance = parseFloat(distanceInput.value);

      let valid = true;

      document.getElementById("titleError").hidden = Boolean(titleVal);
      if (!titleVal) valid = false;

      document.getElementById("addressError").hidden = Boolean(addrVal);
      if (!addrVal) valid = false;

      document.getElementById("rentError").hidden = rentVal > 0;
      if (!(rentVal > 0)) valid = false;

      document.getElementById("descError").hidden = descVal.length >= 20;
      if (descVal.length < 20) valid = false;

      document.getElementById("postConfirmError").hidden = confirmed;
      if (!confirmed) valid = false;

      if (
        !Number.isInteger(currentOccupants) ||
        currentOccupants < 0 ||
        !Number.isInteger(spacesAvailable) ||
        spacesAvailable < 1
      ) {
        alert("Please enter valid occupancy numbers.");
        valid = false;
      }

      if (!Number.isFinite(distance) || distance <= 0) {
        alert("Please enter a valid distance from KU.");
        valid = false;
      }

      if (!moveInInput.value) {
        alert("Please select an available move-in date.");
        valid = false;
      }
      console.log("FORM VALIDATION:", {
        valid,
        titleVal,
        addrVal,
        rentVal,
        descLength: descVal.length,
        confirmed,
        currentOccupants,
        spacesAvailable,
        distance,
        moveInDate: moveInInput.value,
      });

      if (!valid) return;

      // Convert frontend room types to Django choice values
      const propertyTypeMap = {
        "Shared apartment": "shared_apartment",
        Bedsitter: "bedsitter",
        "Single room": "single_room",
        "1 Bedroom": "one_bedroom",
      };

      // Collect selected amenities
      const selectedAmenities = Array.from(amenityCheckboxes)
        .filter((cb) => cb.checked)
        .map((cb) => cb.value);

      // Prepare data for Django
      const formData = new FormData();

      formData.append("title", titleVal);
      formData.append("description", descVal);
      formData.append("location", locationSelect.value);
      formData.append("address", addrVal);
      formData.append("distance_from_ku", distance);
      formData.append("property_type", propertyTypeMap[typeSelect.value]);
      formData.append("total_rent", rentVal);
      formData.append("deposit", parseFloat(depositInput.value) || 0);
      formData.append("current_occupants", currentOccupants);
      formData.append("spaces_available", spacesAvailable);
      formData.append("furnished", selectedAmenities.includes("Furnished"));
      formData.append("utilities_included", false);
      formData.append("move_in_date", moveInInput.value);
      formData.append("amenities", selectedAmenities.join(", "));

      // Attach actual image files
      uploadedPhotos.forEach((photo) => {
        formData.append("uploaded_photos", photo.file);
      });

      const publishButton = document.getElementById("publishRoomBtn");
      publishButton.disabled = true;
      publishButton.textContent = "Submitting...";

      try {
        const response = await fetch(`${API_BASE_URL}/listings/`, {
          method: "POST",
          headers: {
            Authorization: `Token ${sessionStorage.getItem("kejaniToken")}`,
          },
          body: formData,
        });

        const data = await response.json();

        if (!response.ok) {
          console.error("Listing submission error:", data);
          throw new Error(
            typeof data === "object"
              ? JSON.stringify(data)
              : "Could not submit listing.",
          );
        }

        // Display the actual saved listing information
        summaryBox.innerHTML = `
          <div class="summary-item">
            <span>Listing ID</span>
            <strong>${data.id}</strong>
          </div>
          <div class="summary-item">
            <span>Title</span>
            <strong>${titleVal}</strong>
          </div>
          <div class="summary-item">
            <span>Location</span>
            <strong>${locationSelect.value}</strong>
          </div>
          <div class="summary-item">
            <span>Monthly rent</span>
            <strong>KSh ${rentVal.toLocaleString()}</strong>
          </div>
          <div class="summary-item">
            <span>Room type</span>
            <strong>${typeSelect.value}</strong>
          </div>
          <div class="summary-item">
            <span>Verification status</span>
            <strong>Pending</strong>
          </div>
        `;

        layoutEl.hidden = true;
        successEl.hidden = false;

        console.log("SUCCESS DISPLAY CHECK:", {
          layoutHidden: layoutEl.hidden,
          successHidden: successEl.hidden,
          successDisplay: getComputedStyle(successEl).display,
        });

        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (error) {
        console.error("Error submitting listing:", error);
        alert(
          "Your listing could not be submitted. Please check the details and try again.",
        );
      } finally {
        publishButton.disabled = false;
        publishButton.textContent = "Publish listing";
      }
    });
  }

  if (postAnotherBtn) {
    postAnotherBtn.addEventListener("click", function () {
      form.reset();
      uploadedPhotos = [];
      renderPhotoStrip();
      if (descCount) descCount.textContent = "0 / 800";
      updatePreview();
      successEl.hidden = true;
      layoutEl.hidden = false;
    });
  }

  // Initialize default date & preview
  if (moveInInput && !moveInInput.value) {
    moveInInput.valueAsDate = new Date();
  }
  updatePreview();
});
