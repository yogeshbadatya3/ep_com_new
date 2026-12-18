"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { usePathname, useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import {
  completeLogin,
  selectAuth,
  updateStoredProfile,
} from "../../lib/store/auth-slice";
import {
  completeMobileOtpProfile,
  resendMobileOtp,
  resendProfileMobileOtp,
  sendProfileMobileOtp,
  sendMobileOtp,
  socialLogin,
  verifyProfileMobileOtp,
  verifyMobileOtp,
} from "../../lib/services/auth-service";
const STEP_MOBILE = "mobile";
const STEP_OTP = "otp";
const STEP_DETAILS = "details";
const STEP_PROFILE = "profile";
const STEP_PROFILE_OTP = "profile-otp";
const MOBILE_COUNTRY_CODE = "+91";

function maskMobileNumber(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.length <= 4) return digits;
  return `${digits.slice(0, 2)}${"•".repeat(digits.length - 4)}${digits.slice(-2)}`;
}

// Rotates under the heading in the blue brand panel.
const FEATURES = [
  "Stock Watchlist",
  "Price Alerts",
  "IPO Updates",
  "Market Outlook",
  "FII & DII Data",
];
const FEATURE_INTERVAL_MS = 2400;

// Topographic lines drawn faintly over the brand panel.
function BrandContours() {
  return (
    <svg
      className="position-absolute top-0 start-0 w-100 h-100 opacity-25 pe-none"
      viewBox="0 0 400 480"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="#fff"
      strokeWidth="1.2"
      aria-hidden="true"
    >
      <path d="M120 300c-40-10-62-48-48-86s60-52 98-40 58 50 44 86-54 50-94 40z" />
      <path d="M118 322c-58-14-88-68-68-120s84-76 138-58 82 72 62 124-74 70-132 54z" />
      <path d="M112 346c-76-18-114-90-88-158s110-100 180-76 108 94 82 162-98 92-174 72z" />
      <path d="M106 372c-94-22-142-112-108-196s136-124 222-94 134 116 102 200-122 114-216 90z" />
      <path d="M100 400c-112-26-170-134-130-234s162-148 264-112 160 138 122 238-146 136-256 108z" />
      <path d="M92 430c-130-30-198-156-152-272s188-172 306-130 186 160 142 276-170 158-296 126z" />
      <path d="M84 462c-148-34-226-178-174-310s214-196 348-148 212 182 162 314-194 180-336 144z" />
      <path d="M300 40c30 6 46 32 36 58s-42 34-68 26-38-34-28-58 30-32 60-26z" />
      <path d="M304 18c44 8 68 46 54 84s-62 50-100 38-56-50-42-86 44-46 88-36z" />
      <path d="M308-6c58 12 90 62 70 112s-82 66-132 50-74-66-54-114 58-60 116-48z" />
      <path d="M330 420c22 0 38 14 38 32s-16 30-38 30-38-12-38-30 16-32 38-32z" />
      <path d="M332 396c38 0 64 24 64 54s-26 52-64 52-64-22-64-52 26-54 64-54z" />
    </svg>
  );
}

function FeatureRotator({ index }) {
  return (
    <div className="d-flex align-items-center gap-3 flex-md-column align-items-md-start">
      <span
        className="bg-white rounded-1 flex-shrink-0 d-none d-md-block"
        style={{ width: 44, height: 7 }}
      />
      <span
        className="bg-white rounded-1 flex-shrink-0 d-md-none"
        style={{ width: 20, height: 4 }}
      />
      <span className="flex-grow-1 fw-bold fs-5 text-nowrap" aria-live="polite">
        {FEATURES[index]}
      </span>
      <span className="d-flex gap-1 flex-shrink-0">
        {FEATURES.map((feature, dotIndex) => (
          <span
            key={feature}
            className={`rounded-pill bg-white ${dotIndex === index ? "" : "opacity-50"}`}
            style={{ width: dotIndex === index ? 18 : 6, height: 6 }}
          />
        ))}
      </span>
    </div>
  );
}

function readGoogleProfile(credential) {
  const encodedPayload = credential.split(".")[1];
  const normalizedPayload = encodedPayload
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const paddedPayload = normalizedPayload.padEnd(
    Math.ceil(normalizedPayload.length / 4) * 4,
    "=",
  );
  const bytes = Uint8Array.from(window.atob(paddedPayload), (character) =>
    character.charCodeAt(0),
  );

  return JSON.parse(new TextDecoder().decode(bytes));
}

function getNameFromEmail(email) {
  return String(email || "")
    .split("@")[0]
    .trim();
}

function getProfileFirstName(user = {}) {
  const firstName = String(user.firstName || "").trim();
  if (firstName && !firstName.includes("@")) return firstName;
  const emailName = getNameFromEmail(user.email).split(/[._-]+/)[0] || "";
  return emailName
    ? emailName.charAt(0).toUpperCase() + emailName.slice(1)
    : "";
}

function getDisplayName(profile = {}, email = "") {
  const name =
    profile.name ||
    profile.fullName ||
    profile.full_name ||
    [
      profile.firstName ||
        profile.first_name ||
        profile.given_name ||
        profile.givenName,
      profile.middle_name || profile.middleName,
      profile.last_name || profile.lastName || profile.family_name,
    ]
      .filter(Boolean)
      .join(" ");

  if (name && !String(name).includes("@")) {
    return String(name).trim();
  }

  return getNameFromEmail(email) || "User";
}

// Google only accepts localhost and domain names as authorized origins, so on a
// raw IP address (e.g. http://192.168.1.98:3000 from a phone on the LAN) its
// button and One Tap fail with "The given origin is not allowed". Skip them
// there. Call only in the browser.
export function isGoogleSignInAvailable() {
  const host = window.location.hostname;
  return !/^\d{1,3}(\.\d{1,3}){3}$/.test(host) && !host.includes(":");
}

// Reads the Google profile in the browser and returns it for completeLogin.
// Shared by this modal and GoogleSignInPrompt.
export async function signInWithGoogleCredential(credential) {
  if (!credential) {
    throw new Error("Google sign-in was not completed.");
  }

  const googleProfile = readGoogleProfile(credential);
  const googleEmail = googleProfile.email || "";
  const displayName = getDisplayName(googleProfile, googleEmail);

  const [{ GoogleAuthProvider, signInWithCredential }, { firebaseAuth }] =
    await Promise.all([import("firebase/auth"), import("../../lib/firebase")]);
  const firebaseCredential = GoogleAuthProvider.credential(credential);
  await signInWithCredential(firebaseAuth, firebaseCredential);
  // Exchange the Google ID token for an EquityPandit session on the server.
  // The server action stores the session in the httpOnly auth cookie.
  const session = await socialLogin("google", credential, { source: "google" });

  return {
    ...session.user,
    id: session.user?.id || googleProfile?.sub || "",
    name: session.user?.name || displayName,
    email: session.user?.email || googleEmail,
    firstName: session.user?.firstName || googleProfile?.given_name || "",
    lastName: session.user?.lastName || googleProfile?.family_name || "",
    source: session.source || "google",
    socialProvider: "google",
    googleProviderId:
      session.user?.googleProviderId || googleProfile?.sub || "",
  };
}

const GoogleButtonContainer = memo(
  function GoogleButtonContainer({ onSuccess, onError }) {
    return (
      <div className="d-flex justify-content-center">
        <GoogleLogin
          onSuccess={onSuccess}
          onError={onError}
          type="standard"
          theme="outline"
          text="continue_with"
          shape="rectangular"
          size="large"
          logo_alignment="left"
          width="270"
        />
      </div>
    );
  },
  () => true,
);

export function LoginModal({ GoogleAuth }) {
  const dispatch = useDispatch();
  const { isLoginDone, user: currentUser } = useSelector(selectAuth);
  const pathname = usePathname();
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProfileCompletion, setIsProfileCompletion] = useState(false);
  const [profileMobileProof, setProfileMobileProof] = useState("");
  const closeLoginModal = useCallback(() => {
    setIsModalOpen(false);
    setIsProfileCompletion(false);
    setProfileMobileProof("");
  }, []);
  const login = useCallback(
    (user) => {
      dispatch(completeLogin(user));
      closeLoginModal();
      router.refresh();
    },
    [closeLoginModal, dispatch, router],
  );
  const [step, setStep] = useState(STEP_MOBILE);
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);
  const [featureIndex, setFeatureIndex] = useState(0);
  const [completionProof, setCompletionProof] = useState("");
  const [profileDetails, setProfileDetails] = useState({
    firstName: "",
    email: "",
    state: "",
    dob: "",
  });

  const backdropRef = useRef(null);
  const mobileRef = useRef(null);
  const otpRef = useRef(null);
  const nameRef = useRef(null);
  const otpInputRefs = useRef([]);
  const pageClickCountRef = useRef(0);

  useEffect(() => {
    const openLoginModal = () => {
      if (
        isLoginDone === true &&
        (currentUser?.source === "google" ||
          currentUser?.socialProvider === "google") &&
        !currentUser?.mobile
      ) {
        setProfileDetails({
          firstName: getProfileFirstName(currentUser),
          email: currentUser.email || "",
          state: currentUser.state || "",
          dob: currentUser.dob || "",
        });
        setIsProfileCompletion(true);
        setStep(STEP_PROFILE);
      } else {
        setIsProfileCompletion(false);
      }
      setIsModalOpen(true);
    };
    const handlePromptClick = (event) => {
      if (event.target.closest?.("[data-open-login]")) {
        openLoginModal();
        return;
      }

      if (isModalOpen) return;

      // The page-wide five-click prompt is only intended for logged-out users.
      if (isLoginDone === true) {
        pageClickCountRef.current = 0;
        return;
      }

      pageClickCountRef.current += 1;
      if (pageClickCountRef.current >= 5) {
        pageClickCountRef.current = 0;
        openLoginModal();
      }
    };

    window.addEventListener("ep:open-login", openLoginModal);
    document.addEventListener("click", handlePromptClick);
    return () => {
      window.removeEventListener("ep:open-login", openLoginModal);
      document.removeEventListener("click", handlePromptClick);
    };
  }, [currentUser, isLoginDone, isModalOpen]);

  useEffect(() => {
    if (pathname === "/login") setIsModalOpen(true);
  }, [pathname]);

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }

    setStep(isProfileCompletion ? STEP_PROFILE : STEP_MOBILE);
    setMobile("");
    setOtp("");
    setCompletionProof("");
    setProfileMobileProof("");
    if (!isProfileCompletion)
      setProfileDetails({ firstName: "", email: "", state: "", dob: "" });
    setError("");
    setSuccess("");
    setLoading(false);
    setResendCountdown(0);
  }, [isModalOpen]);

  useEffect(() => {
    if (!isModalOpen || resendCountdown <= 0) return;

    const timer = window.setTimeout(() => {
      setResendCountdown((remaining) => Math.max(remaining - 1, 0));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [isModalOpen, resendCountdown]);

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }

    const featureTimer = window.setInterval(() => {
      setFeatureIndex((index) => (index + 1) % FEATURES.length);
    }, FEATURE_INTERVAL_MS);

    return () => window.clearInterval(featureTimer);
  }, [isModalOpen]);

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }

    const focusTarget =
      step === STEP_DETAILS
        ? nameRef
        : step === STEP_PROFILE
          ? mobileRef
          : step === STEP_OTP || step === STEP_PROFILE_OTP
            ? otpRef
            : mobileRef;
    const focusTimer = window.setTimeout(() => {
      focusTarget.current?.focus();
    }, 80);

    return () => window.clearTimeout(focusTimer);
  }, [isModalOpen, step]);

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }

    const body = document.body;
    const html = document.documentElement;

    const previousBodyOverflow = body.style.overflow;
    const previousHtmlOverflow = html.style.overflow;

    body.style.overflow = "hidden";
    html.style.overflow = "hidden";

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        closeLoginModal();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      body.style.overflow = previousBodyOverflow;
      html.style.overflow = previousHtmlOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isModalOpen, closeLoginModal]);

  const handleBackdropClick = useCallback(
    (event) => {
      if (event.target === backdropRef.current) {
        closeLoginModal();
      }
    },
    [closeLoginModal],
  );

  const handleGoogleSuccess = useCallback(
    async (credentialResponse) => {
      if (!credentialResponse?.credential) {
        setError("Google sign-in was not completed.");
        return;
      }

      setError("");
      setSuccess("");
      // setLoading(true);

      try {
        login(await signInWithGoogleCredential(credentialResponse.credential));
      } catch (caughtError) {
        setError(caughtError.message || "Unable to read your Google profile.");
      } finally {
        // setLoading(false);
      }
    },
    [login],
  );

  const handleGoogleError = useCallback(() => {
    setError("Google sign-in was not completed.");
  }, []);

  async function handleSendOtp(event) {
    event?.preventDefault();

    const cleanMobile = mobile.replace(/\D/g, "").slice(0, 10);

    if (!/^\d{10}$/.test(cleanMobile)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await sendMobileOtp(MOBILE_COUNTRY_CODE, cleanMobile);
      setSuccess(`OTP sent to ${MOBILE_COUNTRY_CODE} ${cleanMobile}`);
      setResendCountdown(15);
      setStep(STEP_OTP);
    } catch (caughtError) {
      setError(caughtError.message || "Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp(event) {
    event?.preventDefault();
    if (resendCountdown > 0 || loading) return;

    const cleanMobile = mobile.replace(/\D/g, "").slice(0, 10);
    if (!/^\d{10}$/.test(cleanMobile)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await resendMobileOtp(MOBILE_COUNTRY_CODE, cleanMobile);
      setSuccess(`OTP resent to ${MOBILE_COUNTRY_CODE} ${cleanMobile}`);
      setResendCountdown(15);
    } catch (caughtError) {
      setError(
        caughtError.message || "Failed to resend OTP. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(event) {
    event.preventDefault();

    const cleanOtp = otp.trim();
    const cleanMobile = mobile.replace(/\D/g, "").slice(0, 10);

    if (cleanOtp.length !== 4) {
      setError("Please enter the 4-digit OTP.");
      return;
    }

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const data = await verifyMobileOtp(
        MOBILE_COUNTRY_CODE,
        cleanMobile,
        cleanOtp,
      );
      if (data?.actionError) throw new Error(data.actionError);
      if (data?.requiresDetails) {
        setCompletionProof(data.proof);
        setProfileDetails(data.details);
        setStep(STEP_DETAILS);
        setSuccess("");
        return;
      }
      if (!data?.authenticated) {
        throw new Error(
          "Login succeeded, but no application session was returned.",
        );
      }
      const profile = data?.user || {};
      const displayName = getDisplayName(profile, "");
      const userPayload = {
        ...profile,
        name: displayName,
        mobile: cleanMobile,
        source: "mobileOtp",
      };

      login(userPayload);
    } catch (caughtError) {
      setError(caughtError.message || "Invalid OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCompleteProfile(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = await completeMobileOtpProfile(
        completionProof,
        profileDetails,
      );
      if (data?.actionError) throw new Error(data.actionError);
      if (!data?.authenticated) throw new Error("Unable to complete sign-in.");
      login({
        ...data.user,
        mobile: mobile.replace(/\D/g, "").slice(0, 10),
        source: "mobileOtp",
      });
    } catch (caughtError) {
      setError(caughtError.message || "Unable to save your details.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSendProfileOtp(event) {
    event.preventDefault();
    const cleanMobile = mobile.replace(/\D/g, "").slice(0, 10);
    if (!/^\d{10}$/.test(cleanMobile)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const result = await sendProfileMobileOtp(currentUser?.profileProof, {
        mobile: cleanMobile,
        firstName: profileDetails.firstName,
        state: profileDetails.state,
        dob: profileDetails.dob,
      });
      if (result?.actionError) throw new Error(result.actionError);
      setMobile(cleanMobile);
      setProfileMobileProof(result.verificationProof);
      setStep(STEP_PROFILE_OTP);
      setResendCountdown(15);
      setSuccess(
        result.message || `OTP sent to ${MOBILE_COUNTRY_CODE} ${cleanMobile}`,
      );
    } catch (caughtError) {
      setError(caughtError.message || "Unable to send OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyProfileOtp(event) {
    event.preventDefault();
    if (!/^\d{4}$/.test(otp)) {
      setError("Please enter the 4-digit OTP.");
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const result = await verifyProfileMobileOtp(profileMobileProof, otp);
      if (result?.actionError) throw new Error(result.actionError);
      const { profileProof, ...savedUser } = currentUser || {};
      dispatch(
        updateStoredProfile({
          ...savedUser,
          ...result.user,
          clientOnly: false,
        }),
      );
      setIsModalOpen(false);
      setIsProfileCompletion(false);
      setProfileMobileProof("");
      setOtp("");
      router.refresh();
    } catch (caughtError) {
      setError(caughtError.message || "Unable to verify OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResendProfileOtp() {
    if (resendCountdown > 0 || loading) return;

    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const result = await resendProfileMobileOtp(profileMobileProof);
      if (result?.actionError) throw new Error(result.actionError);
      setSuccess(result.message || "OTP resent to your mobile number.");
      setResendCountdown(15);
    } catch (caughtError) {
      setError(caughtError.message || "Unable to resend OTP.");
    } finally {
      setLoading(false);
    }
  }

  if (!isModalOpen) {
    return <GoogleAuth />;
  }

  const changeMobile = () => {
    setError("");
    setSuccess("");
    setOtp("");
    setCompletionProof("");
    setResendCountdown(0);
    setStep(STEP_MOBILE);
  };
  const changeProfileMobile = () => {
    setStep(STEP_PROFILE);
    setOtp("");
    setError("");
    setSuccess("");
    setResendCountdown(0);
  };

  const isMobileError =
    error === "Please enter a valid 10-digit mobile number.";
  const maskedMobile = maskMobileNumber(mobile);
  const isOtpStep = step === STEP_OTP || step === STEP_PROFILE_OTP;
  const otpSuccessNotice =
    success && !error && isOtpStep ? (
      <div
        className="alert alert-success py-2 px-3 small d-flex align-items-center gap-1"
        role="status"
      >
        <span
          className="flex-grow-1 text-nowrap"
          style={{ fontSize: "0.6875rem" }}
        >
          Enter the 4-digit OTP sent to {MOBILE_COUNTRY_CODE} {maskedMobile}
        </span>
        <button
          type="button"
          className="btn btn-link text-success p-0"
          onClick={
            step === STEP_PROFILE_OTP ? changeProfileMobile : changeMobile
          }
          aria-label="Change mobile number"
          title="Change mobile number"
        >
          <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
        </button>
      </div>
    ) : null;

  const termsNote = (
    <p
      className="small text-body-secondary text-start mt-1 mb-0"
      style={{ fontSize: "0.6875rem" }}
    >
      By logging in, you agree to our{" "}
      <a
        href="https://equitypandit.in/terms-conditions"
        className="text-decoration-none"
        target="_blank"
        rel="noreferrer"
      >
        Terms &amp; Conditions
      </a>.
    </p>
  );

  const modal = (
    <div
      className="modal fade show d-block position-fixed top-0 start-0 w-100 h-100 overflow-y-auto bg-dark bg-opacity-50"
      style={{
        zIndex: 99999,
        backgroundColor: "rgba(0, 0, 0, 0.55)",
      }}
      ref={backdropRef}
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="modal-dialog modal-dialog-centered modal-lg px-2">
        <div className="modal-content border-0 shadow-lg overflow-hidden text-body rounded-4">
          <div className="row g-0">
            {/* Brand panel: full on desktop, a compact strip on phones */}
            <div
              className="col-12 col-md-6 position-relative overflow-hidden text-white p-4 p-md-5 d-flex flex-column gap-3"
              style={{
                background: "linear-gradient(135deg, #164984 0%, #103866 100%)",
              }}
            >
              <BrandContours />

              <button
                type="button"
                className="btn-close btn-close-white position-absolute top-0 end-0 m-3 d-md-none"
                style={{ zIndex: 2 }}
                onClick={closeLoginModal}
                aria-label="Close"
              />

              <div className="position-relative d-flex align-items-center gap-2 pe-5 pe-md-0 mb-md-4">
                <img
                  src="/images/home/EP.svg"
                  alt="EquityPandit mark"
                  width={36}
                  height={36}
                  className="flex-shrink-0"
                />
                <img
                  src="/images/EquityPandit.svg"
                  alt="EquityPandit"
                  width={121}
                  height={20}
                  className="d-none d-md-block"
                />
                <span className="fw-bold d-md-none">
                  Smarter Market Insights.
                </span>
              </div>

              <h2 className="position-relative display-6 fw-bold lh-sm d-none d-md-block">
                Smarter Market Insights.
              </h2>

              {/* Phones: a divider line above the rotating feature */}
              <div className="position-relative mt-md-auto">
                <hr className="border-white opacity-25 mt-0 mb-3 d-md-none" />
                <FeatureRotator index={featureIndex} />
              </div>
            </div>

            {/* Form panel */}
            <div className="col-12 col-md-6 position-relative p-4 p-md-5 d-flex flex-column">
              <button
                type="button"
                className="btn-close position-absolute top-0 end-0 m-3 d-none d-md-block"
                style={{ zIndex: 2 }}
                onClick={closeLoginModal}
                aria-label="Close"
              />

              {error && (!isMobileError || isProfileCompletion) ? (
                <div
                  className="alert alert-danger py-2 px-3 small"
                  role="alert"
                >
                  {error}
                </div>
              ) : null}

              {success && !error && !isOtpStep ? (
                <div
                  className="alert alert-success py-2 px-3 small"
                  role="status"
                >
                  {success}
                </div>
              ) : null}

              {step === STEP_MOBILE ? (
                <form
                  onSubmit={handleSendOtp}
                  noValidate
                  className="d-flex flex-column flex-grow-1"
                >
                  <h3
                    id="auth-modal-title"
                    className="fs-4 fw-bold text-body-emphasis text-center mb-4"
                  >
                    Welcome to EquityPandit
                  </h3>

                  {isGoogleSignInAvailable() ? (
                    <>
                      <GoogleButtonContainer
                        onSuccess={handleGoogleSuccess}
                        onError={handleGoogleError}
                      />

                      <div className="d-flex align-items-center gap-3 my-3 text-body-secondary small">
                        <span className="flex-grow-1 border-top" aria-hidden="true" />
                        <span className="px-1">OR</span>
                        <span className="flex-grow-1 border-top" aria-hidden="true" />
                      </div>
                    </>
                  ) : null}

                  <div className="w-100 mb-2">
                    <label
                      htmlFor="auth-mobile"
                      className={`form-label fw-semibold small mb-2 ${isMobileError ? "text-danger" : "text-body-emphasis"}`}
                    >
                      Enter Your Mobile Number
                    </label>
                    <div
                      className={`input-group w-100 border rounded-2 overflow-hidden ${isMobileError ? "border-danger" : "border-secondary-subtle"}`}
                    >
                      <span className="input-group-text bg-transparent border-0 border-end rounded-0 gap-1 text-body-secondary">
                        <i
                          className="fa-solid fa-mobile-screen-button"
                          aria-hidden="true"
                        />
                        {MOBILE_COUNTRY_CODE}
                      </span>
                      <input
                        id="auth-mobile"
                        ref={mobileRef}
                        type="tel"
                        className="form-control bg-transparent border-0 shadow-none"
                        value={mobile}
                        onChange={(event) =>
                          setMobile(
                            event.target.value.replace(/\D/g, "").slice(0, 10),
                          )
                        }
                        required
                        autoComplete="tel-national"
                        inputMode="numeric"
                        maxLength={10}
                        pattern="[0-9]{10}"
                        disabled={loading}
                      />
                    </div>
                  </div>
                  {isMobileError ? (
                    <div className="text-danger small mt-2" role="alert">
                      {error}
                    </div>
                  ) : null}

                  {termsNote}
                  <button
                    type="submit"
                    className="btn btn-primary btn-lg fs-6 w-100 fw-semibold d-flex align-items-center justify-content-center gap-2 mt-3"
                    disabled={loading}
                  >
                    {loading ? (
                      <span
                        className="spinner-border spinner-border-sm"
                        role="status"
                        aria-hidden="true"
                      />
                    ) : null}
                    {loading ? "Sending OTP..." : "Continue"}
                  </button>
                </form>
              ) : step === STEP_DETAILS ? (
                <form
                  onSubmit={handleCompleteProfile}
                  className="d-flex flex-column flex-grow-1"
                >
                  <button
                    type="button"
                    className="btn btn-link link-secondary text-decoration-none small p-0 align-self-start mb-3"
                    onClick={changeMobile}
                    disabled={loading}
                  >
                    Back
                  </button>
                  <h3
                    id="auth-modal-title"
                    className="fs-4 fw-bold text-center mb-2"
                  >
                    Update profile
                  </h3>
                  <p className="small text-body-secondary text-center mb-3">
                    {MOBILE_COUNTRY_CODE} {mobile} is verified. Complete your
                    profile to continue.
                  </p>
                  {[
                    {
                      key: "firstName",
                      label: "First name",
                      type: "text",
                      autoComplete: "given-name",
                    },
                    {
                      key: "email",
                      label: "Email address",
                      type: "email",
                      autoComplete: "email",
                    },
                    {
                      key: "state",
                      label: "State",
                      type: "text",
                      autoComplete: "address-level1",
                    },
                    {
                      key: "dob",
                      label: "Date of birth (optional)",
                      type: "date",
                      autoComplete: "bday",
                    },
                  ].map((field) => (
                    <div className="mb-3" key={field.key}>
                      <label
                        htmlFor={`auth-${field.key}`}
                        className="form-label small"
                      >
                        {field.label}
                      </label>
                      <input
                        id={`auth-${field.key}`}
                        ref={field.key === "firstName" ? nameRef : undefined}
                        className="form-control"
                        type={field.type}
                        autoComplete={field.autoComplete}
                        value={profileDetails[field.key]}
                        required={field.key !== "dob"}
                        disabled={loading}
                        onChange={(event) =>
                          setProfileDetails((previous) => ({
                            ...previous,
                            [field.key]: event.target.value,
                          }))
                        }
                      />
                    </div>
                  ))}
                  <button
                    type="submit"
                    className="btn btn-primary w-100 mt-auto"
                    disabled={loading}
                  >
                    {loading ? "Updating..." : "Update profile"}
                  </button>
                  {termsNote}
                </form>
              ) : step === STEP_PROFILE ? (
                <form
                  onSubmit={handleSendProfileOtp}
                  className="d-flex flex-column flex-grow-1"
                >
                  <h3
                    id="auth-modal-title"
                    className="fs-4 fw-bold text-center mb-2"
                  >
                    Update profile
                  </h3>
                  <p className="small text-body-secondary text-center mb-3">
                    Add and verify a mobile number to use your watchlist.
                  </p>
                  <div className="mb-3 d-none">
                    <label
                      htmlFor="profile-first-name"
                      className="form-label small"
                    >
                      First name
                    </label>
                    <input
                      id="profile-first-name"
                      ref={nameRef}
                      className="form-control"
                      type="text"
                      autoComplete="given-name"
                      value={profileDetails.firstName}
                      disabled={loading}
                      onChange={(event) =>
                        setProfileDetails((previous) => ({
                          ...previous,
                          firstName: event.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="mb-3 d-none">
                    <label htmlFor="profile-email" className="form-label small">
                      Email address
                    </label>
                    <input
                      id="profile-email"
                      className="form-control"
                      type="email"
                      autoComplete="email"
                      value={profileDetails.email}
                      readOnly
                    />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="profile-state" className="form-label small">
                      State
                    </label>
                    <input
                      id="profile-state"
                      className="form-control"
                      type="text"
                      autoComplete="address-level1"
                      value={profileDetails.state}
                      // required
                      disabled={loading}
                      onChange={(event) =>
                        setProfileDetails((previous) => ({
                          ...previous,
                          state: event.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="profile-dob" className="form-label small">
                      Date of birth (optional)
                    </label>
                    <input
                      id="profile-dob"
                      className="form-control"
                      type="date"
                      autoComplete="bday"
                      value={profileDetails.dob}
                      disabled={loading}
                      onChange={(event) =>
                        setProfileDetails((previous) => ({
                          ...previous,
                          dob: event.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="mb-3">
                    <label
                      htmlFor="profile-mobile"
                      className="form-label small"
                    >
                      Mobile number
                    </label>
                    <div className="input-group">
                      <span className="input-group-text">
                        {MOBILE_COUNTRY_CODE}
                      </span>
                      <input
                        id="profile-mobile"
                        ref={mobileRef}
                        className="form-control"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        maxLength={10}
                        pattern="[0-9]{10}"
                        value={mobile}
                        required
                        disabled={loading}
                        onChange={(event) =>
                          setMobile(
                            event.target.value.replace(/\D/g, "").slice(0, 10),
                          )
                        }
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary w-100 mt-auto"
                    disabled={loading}
                  >
                    {loading ? "Sending OTP..." : "Verify mobile number"}
                  </button>
                  {termsNote}
                </form>
              ) : step === STEP_PROFILE_OTP ? (
                <form
                  onSubmit={handleVerifyProfileOtp}
                  className="d-flex flex-column flex-grow-1"
                >
                  <button
                    type="button"
                    className="btn btn-link link-secondary text-decoration-none small p-0 align-self-start mb-3"
                    onClick={changeProfileMobile}
                    disabled={loading}
                  >
                    Back
                  </button>
                  <h3
                    id="auth-modal-title"
                    className="fs-4 fw-bold text-center mb-2"
                  >
                    Verify OTP
                  </h3>
                  {otpSuccessNotice}
                  <label htmlFor="profile-otp" className="form-label small">
                    One-time password
                  </label>
                  <input
                    id="profile-otp"
                    ref={otpRef}
                    className="form-control text-center fs-4"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={4}
                    pattern="[0-9]{4}"
                    value={otp}
                    required
                    disabled={loading}
                    onChange={(event) =>
                      setOtp(event.target.value.replace(/\D/g, "").slice(0, 4))
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-link text-decoration-none fw-semibold small p-0 mt-3 align-self-center"
                    onClick={handleResendProfileOtp}
                    disabled={loading || resendCountdown > 0}
                  >
                    {resendCountdown > 0
                      ? `Resend OTP in ${resendCountdown}s`
                      : "Resend OTP"}
                  </button>
                  <div className="flex-grow-1 pt-4" />
                  <button
                    type="submit"
                    className="btn btn-primary w-100"
                    disabled={loading || otp.length !== 4}
                  >
                    {loading ? "Verifying..." : "Verify & continue"}
                  </button>
                  {termsNote}
                </form>
              ) : (
                <form
                  onSubmit={handleVerifyOtp}
                  noValidate
                  className="d-flex flex-column flex-grow-1"
                >
                  <button
                    type="button"
                    className="btn btn-link link-secondary text-decoration-none fw-semibold small p-0 align-self-start d-inline-flex align-items-center gap-1 mb-3"
                    onClick={changeMobile}
                    disabled={loading}
                  >
                    <i
                      className="fa-solid fa-chevron-left small"
                      aria-hidden="true"
                    />
                    Back
                  </button>

                  <h3
                    id="auth-modal-title"
                    className="fs-4 fw-bold text-body-emphasis text-center mb-2"
                  >
                    Verify OTP
                  </h3>
                  {otpSuccessNotice}
                  <div
                    className="d-flex justify-content-center gap-3 mt-4"
                    role="group"
                    aria-label="4-digit OTP"
                  >
                    {Array.from({ length: 4 }, (_, index) => (
                      <input
                        key={index}
                        id={index === 0 ? "auth-otp" : undefined}
                        ref={(element) => {
                          otpInputRefs.current[index] = element;
                          if (index === 0) otpRef.current = element;
                        }}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={4}
                        className={`form-control bg-transparent border border-secondary-subtle rounded-1 shadow-none text-center fs-3 fw-bold text-body-emphasis p-0 ${otp[index] ? "border-primary" : ""}`}
                        // Bootstrap has no fixed-size utilities for the boxes
                        style={{ width: 54, height: 58 }}
                        value={otp[index] || ""}
                        onChange={(event) => {
                          const digits = event.target.value
                            .replace(/\D/g, "")
                            .slice(0, 4);
                          const chars = otp.split("");
                          if (digits.length > 1) {
                            digits.split("").forEach((digit, digitIndex) => {
                              chars[digitIndex] = digit;
                            });
                            setOtp(chars.join("").slice(0, 4));
                            otpInputRefs.current[
                              Math.min(digits.length, 4) - 1
                            ]?.focus();
                            return;
                          }
                          chars[index] = digits;
                          setOtp(chars.join("").slice(0, 4));
                          if (digits && index < 3)
                            otpInputRefs.current[index + 1]?.focus();
                        }}
                        onKeyDown={(event) => {
                          if (
                            event.key === "Backspace" &&
                            !otp[index] &&
                            index > 0
                          ) {
                            otpInputRefs.current[index - 1]?.focus();
                          }
                        }}
                        required
                        autoComplete={index === 0 ? "one-time-code" : "off"}
                        aria-label={`OTP digit ${index + 1}`}
                        disabled={loading}
                      />
                    ))}
                  </div>

                  <p className="small text-body-secondary text-center mt-4 mb-0">
                    Didn&apos;t get it?{" "}
                    <button
                      type="button"
                      className="btn btn-link text-decoration-none fw-semibold small p-0 align-baseline"
                      onClick={handleResendOtp}
                      disabled={loading || resendCountdown > 0}
                    >
                      {resendCountdown > 0
                        ? `Resend OTP in ${resendCountdown}s`
                        : "Resend OTP"}
                    </button>
                  </p>

                  <div className="flex-grow-1 pt-4" />
                  <button
                    type="submit"
                    className="btn btn-primary btn-lg fs-6 w-100 fw-semibold d-flex align-items-center justify-content-center gap-2"
                    disabled={loading || otp.length !== 4}
                  >
                    {loading ? (
                      <span
                        className="spinner-border spinner-border-sm"
                        role="status"
                        aria-hidden="true"
                      />
                    ) : null}
                    {loading ? "Verifying..." : "Verify & Continue"}
                  </button>
                  {termsNote}
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
  return <GoogleAuth>{modal}</GoogleAuth>;
}
