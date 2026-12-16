"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  noticeRequested,
  selectAuth,
  selectIsLoginDone,
  completeLogout,
  updateStoredProfile,
} from "../lib/store/auth-slice";
import {
  getProfile,
  updateProfile,
  sendProfileMobileOtp,
  resendProfileMobileOtp,
  verifyProfileMobileOtp,
} from "../lib/services/auth-service";
import { LoginRequiredPage } from "./auth/LoginRequiredPage";
import AccountMenu from "./AccountMenu";

const INITIAL_FORM_DATA = {
  name: "",
  firstName: "",
  lastName: "",
  gender: "",
  country: "",
  state: "",
  city: "",
  mobile: "",
  email: "",
  dob: "",
  hasGst: false,
  gstCompanyName: "",
  gstNumber: "",
  gstCompanyAddress: "",
};

const COUNTRY_SUGGESTIONS = [
  { value: "INDIA", label: "India" },
  { value: "UNITED STATES", label: "United States" },
  { value: "UNITED KINGDOM", label: "United Kingdom" },
  { value: "CANADA", label: "Canada" },
  { value: "AUSTRALIA", label: "Australia" },
  { value: "UNITED ARAB EMIRATES", label: "United Arab Emirates" },
  { value: "SINGAPORE", label: "Singapore" },
];

const INDIA_STATE_SUGGESTIONS = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
];

function toFormData(profile = {}) {
  const name = profile.name || profile.fullName || "";
  const parts = String(name).trim().split(/\s+/);
  const gstCompanyName =
    profile.companyName ||
    profile.company_name ||
    profile.gstCompanyName ||
    profile.gst_company_name ||
    "";
  const gstNumber =
    profile.gstNumber ||
    profile.gstNo ||
    profile.gst_no ||
    profile.gst_number ||
    "";
  const gstCompanyAddress =
    profile.companyAddress ||
    profile.company_address ||
    profile.gstCompanyAddress ||
    profile.gst_company_address ||
    "";
  const gstFlag =
    profile.isHaveGstRegistration ??
    profile.is_have_gst_registration ??
    profile.hasGst ??
    profile.haveGst ??
    profile.isGstRegistered ??
    profile.gstRegistered;
  const hasGst =
    gstFlag == null
      ? Boolean(gstCompanyName || gstNumber || gstCompanyAddress)
      : [true, 1, "true", "1", "yes"].includes(
          typeof gstFlag === "string" ? gstFlag.trim().toLowerCase() : gstFlag,
        );
  return {
    name,
    firstName: profile.firstName || profile.given_name || parts[0] || "",
    lastName:
      profile.lastName || profile.family_name || parts.slice(1).join(" "),
    email: profile.email || "",
    dob: profile.dob || "",
    gender: String(profile.gender || "").toLowerCase(),
    country: String(profile.country || "").toUpperCase(),
    state:
      INDIA_STATE_SUGGESTIONS.find(
        (state) =>
          state.toLowerCase() === String(profile.state || "").toLowerCase(),
      ) ||
      profile.state ||
      "",
    city: profile.city || "",
    mobile: String(profile.mobile || "").trim(),
    hasGst,
    gstCompanyName,
    gstNumber,
    gstCompanyAddress,
  };
}

export default function UserProfile() {
  const isLoginDone = useSelector(selectIsLoginDone);
  const { user } = useSelector(selectAuth);
  const dispatch = useDispatch();
  const [formData, setFormData] = useState(() =>
    user ? toFormData(user) : INITIAL_FORM_DATA,
  );
  const [hasSavedMobile, setHasSavedMobile] = useState(Boolean(user?.mobile));
  const [mobileProof, setMobileProof] = useState("");
  const [mobileOtp, setMobileOtp] = useState("");
  const [mobileBusy, setMobileBusy] = useState(false);
  const [mobileMessage, setMobileMessage] = useState("");
  const [mobileError, setMobileError] = useState("");
  const activeUser = useRef(user);
  const profileRequest = useRef(0);
  activeUser.current = user;
  const isGoogleUser =
    user?.source === "google" || user?.socialProvider === "google";

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const displayName =
    [formData.firstName.trim(), formData.lastName.trim()]
      .filter(Boolean)
      .join(" ") || formData.name.trim();
  const profileCompletionFields = [
    Boolean(displayName.trim()),
    Boolean(formData.gender),
    Boolean(formData.country),
    Boolean(formData.state),
    Boolean(formData.city),
    Boolean(formData.email),
    hasSavedMobile && formData.mobile.length === 10,
    ...(formData.hasGst
      ? [
          Boolean(formData.gstCompanyName.trim()),
          Boolean(formData.gstNumber.trim()),
          Boolean(formData.gstCompanyAddress.trim()),
        ]
      : []),
  ];
  const profileCompletion = Math.round(
    (profileCompletionFields.filter(Boolean).length /
      profileCompletionFields.length) *
      100,
  );
  const stateSuggestions =
    formData.country.trim().toLowerCase() === "india"
      ? INDIA_STATE_SUGGESTIONS
      : [];
  /*
   * --------------------------------------------------
   * GET PROFILE
   * --------------------------------------------------
   */
  const fetchProfile = useCallback(async () => {
    const requestId = ++profileRequest.current;
    const knownUser = activeUser.current || {};
    const fallback = toFormData(knownUser);
    setFormData(fallback);
    setHasSavedMobile(Boolean(fallback.mobile));
    try {
      setError("");
      if (knownUser.clientOnly) return;

      const response = await getProfile();
      if (requestId !== profileRequest.current) return;
      if (!response?.ok) {
        if (response?.status === 401 || response?.status === 404) {
          dispatch(completeLogout());
          return;
        }
        throw new Error(response?.message || "Unable to load profile.");
      }
      const result = response?.data || {};

      /*
       * Expected response example:
       *
       * {
       *   "success": true,
       *   "data": {
       *     "name": "Rahul Shah",
       *     "firstName": "Rahul",
       *     "lastName": "Shah",
       *     "mobile": "9876543210",
       *     "address": "Ahmedabad, Gujarat"
       *   }
       * }
       *
       * If API directly returns the object,
       * result itself will be used.
       */

      if (activeUser.current?.id !== knownUser.id) return;
      const profile =
        result?.data?.user || result?.user || result?.data || result;
      const profileFields = [
        "id",
        "userId",
        "firstName",
        "name",
        "email",
        "mobile",
      ];
      const hasProfileData =
        profile &&
        typeof profile === "object" &&
        !Array.isArray(profile) &&
        profileFields.some(
          (field) =>
            profile[field] !== null &&
            profile[field] !== undefined &&
            profile[field] !== "",
        );

      // A successful profile response without a user means the local session is
      // stale. Clear it instead of leaving the user on a blank profile screen.
      if (!hasProfileData) {
        dispatch(completeLogout());
        return;
      }

      const populated = toFormData({
        ...knownUser,
        ...Object.fromEntries(
          Object.entries(profile).filter(
            ([, value]) => value != null && value !== "",
          ),
        ),
      });
      setFormData(populated);
      setHasSavedMobile(Boolean(populated.mobile));
      const savedName =
        [populated.firstName.trim(), populated.lastName.trim()]
          .filter(Boolean)
          .join(" ") || populated.name.trim();
      dispatch(
        updateStoredProfile({
          ...knownUser,
          ...profile,
          name: savedName,
          firstName: populated.firstName,
          lastName: populated.lastName,
          email: populated.email || knownUser.email || "",
        }),
      );
    } catch (error) {
      if (requestId !== profileRequest.current) return;
      console.error("PROFILE GET ERROR:", error);

      setError(error?.message || "Unable to load profile.");
    }
  }, [dispatch]);

  /*
   * --------------------------------------------------
   * LOAD PROFILE WHEN PAGE LOADS
   * --------------------------------------------------
   */
  useEffect(() => {
    if (isLoginDone === null) {
      return;
    }

    if (!isLoginDone) {
      setError("Please sign in to view or update your profile.");
      return;
    }

    fetchProfile();
  }, [isLoginDone, user?.id, fetchProfile]);

  /*
   * --------------------------------------------------
   * INPUT CHANGE
   * --------------------------------------------------
   */
  const handleChange = (event) => {
    const { name, value } = event.target;
    if (name === "displayName") {
      const [firstName = "", ...lastName] = value.trim().split(/\s+/);
      setFormData((previousData) => ({
        ...previousData,
        name: value,
        firstName,
        lastName: lastName.join(" "),
      }));
      setError("");
      return;
    }

    const nextValue =
      name === "mobile" ? value.replace(/\D/g, "").slice(0, 10) : value;

    setFormData((previousData) => ({
      ...previousData,
      [name]: nextValue,
      ...(name === "country" && value !== previousData.country
        ? { state: "" }
        : {}),
    }));

    setError("");
    if (name === "mobile") {
      setMobileProof("");
      setMobileOtp("");
      setMobileMessage("");
      setMobileError("");
    }
  };

  /*
   * --------------------------------------------------
   * PUT UPDATE PROFILE
   * --------------------------------------------------
   */
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (formData.mobile && formData.mobile.length !== 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (formData.mobile && !hasSavedMobile) {
      setError(
        "Please verify your mobile number with OTP before saving your profile.",
      );
      return;
    }
    if (user?.clientOnly) {
      setError(
        "Please verify your mobile number to complete your account before saving your profile.",
      );
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        gender: formData.gender,
        dob: formData.dob,
        country: formData.country,
        state: formData.state,
        city: formData.city,
        email: formData.email,
        hasGst: formData.hasGst,
        ...(formData.hasGst && formData.gstCompanyName.trim()
          ? { gstCompanyName: formData.gstCompanyName.trim() }
          : {}),
        ...(formData.hasGst && formData.gstNumber.trim()
          ? { gstNumber: formData.gstNumber.trim() }
          : {}),
        ...(formData.hasGst && formData.gstCompanyAddress.trim()
          ? { gstCompanyAddress: formData.gstCompanyAddress.trim() }
          : {}),
      };

      const response = await updateProfile(payload);
      if (!response?.ok)
        throw new Error(response?.message || "Unable to update profile.");
      const result = response?.data || {};

      const successMessage = result?.message || "Profile updated successfully.";

      dispatch(
        noticeRequested({ variant: "success", message: successMessage }),
      );

      /*
       * Get latest data from API after successful update.
       */
      await fetchProfile();
    } catch (error) {
      console.error("PROFILE PUT ERROR:", error);

      setError(error?.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  /*
   * --------------------------------------------------
   * RESET FORM
   * --------------------------------------------------
   */
  const handleReset = () => {
    setMobileProof("");
    setMobileOtp("");
    setMobileMessage("");
    setMobileError("");
    fetchProfile();
  };

  async function handleSendMobileOtp() {
    setMobileBusy(true);
    setMobileError("");
    setMobileMessage("");
    try {
      const response = mobileProof
        ? await resendProfileMobileOtp(mobileProof)
        : await sendProfileMobileOtp(user?.profileProof, {
            mobile: formData.mobile,
            firstName: formData.firstName,
            state: formData.state,
          });
      if (response?.actionError) throw new Error(response.actionError);
      if (response.verificationProof)
        setMobileProof(response.verificationProof);
      setMobileMessage(response.message);
    } catch (error) {
      setMobileError(error.message || "Unable to send OTP.");
    } finally {
      setMobileBusy(false);
    }
  }

  async function handleVerifyMobileOtp() {
    setMobileBusy(true);
    setMobileError("");
    try {
      const response = await verifyProfileMobileOtp(mobileProof, mobileOtp);
      if (response?.actionError) throw new Error(response.actionError);
      profileRequest.current += 1;
      const { profileProof, ...existingUser } = user || {};
      dispatch(
        updateStoredProfile({
          ...existingUser,
          ...response.user,
          clientOnly: false,
        }),
      );
      setFormData((previous) => ({
        ...previous,
        mobile: response.user.mobile,
      }));
      setHasSavedMobile(true);
      setMobileProof("");
      setMobileOtp("");
      setMobileMessage(response.message);
    } catch (error) {
      setMobileError(error.message || "Unable to verify OTP.");
    } finally {
      setMobileBusy(false);
    }
  }

  /*
   * --------------------------------------------------
   * PROFILE UI
   * --------------------------------------------------
   */
  if (isLoginDone === null)
    return (
      <div className="container py-5 text-center" role="status">
        Loading your profile...
      </div>
    );
  if (!isLoginDone) return <LoginRequiredPage />;

  return (
    <div className="container py-3 py-lg-4 mb-5" style={{ maxWidth: 1070 }}>
      <div className="row g-3 g-lg-4 align-items-start">
        <aside className="col-12 col-md-3 d-none d-md-block">
          <AccountMenu
            active="profile"
            variant="reference"
            user={{ name: displayName }}
          />
        </aside>

        <main className="col-12 col-md-9">
          <header className="mb-3 mb-lg-4">
            <h1 className="h3 fw-bold text-body-emphasis mb-1">My Profile</h1>
            <p className="small text-body-secondary mb-0">
              Manage your personal information and account details.
            </p>
          </header>
          <section
            className="border rounded-3 bg-body p-3 p-md-4 mb-3"
            aria-label="Profile completion"
          >
            <div className="w-100">
              <h2 className="h6 fw-bold mb-1">
                Your profile is {profileCompletion}% complete
              </h2>
              <p className="small text-body-secondary mb-0">
                Complete your profile to get a better experience with
                EquityPandit.
              </p>
              <div
                className="progress mt-3 rounded-pill"
                style={{ height: 6 }}
                role="progressbar"
                aria-label="Profile completion"
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow={profileCompletion}
              >
                <div
                  className="progress-bar bg-success"
                  style={{ width: `${profileCompletion}%` }}
                />
              </div>
            </div>
          </section>
          <div className="border rounded-3 overflow-hidden bg-body">
            <form className="px-3 px-sm-4 pb-3 pb-sm-4" onSubmit={handleSubmit}>
              {/* Error Message */}
              {error && (
                <div className="alert alert-danger mt-4 mb-0" role="alert">
                  {error}
                </div>
              )}

              <section className="py-3 py-sm-4 border-bottom">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <span
                    className="d-inline-flex align-items-center justify-content-center rounded-3 bg-success-subtle text-success flex-shrink-0 lh-1"
                    style={{ width: 36, height: 36 }}
                    aria-hidden="true"
                  >
                    <i className="fa-solid fa-user fa-sm" />
                  </span>
                  <div>
                    <h2 className="h6 fw-bold mb-1">Personal Details</h2>
                    <p className="small text-body-secondary mb-0">
                      Tell us a little about yourself.
                    </p>
                  </div>
                </div>
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label
                      htmlFor="profile-name"
                      className="form-label small fw-semibold"
                    >
                      Full Name
                    </label>
                    <input
                      id="profile-name"
                      name="displayName"
                      type="text"
                      className="form-control fs-6 rounded-3"
                      placeholder="Enter your name"
                      value={displayName}
                      onChange={handleChange}
                      required
                      disabled={saving}
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label
                      htmlFor="gender"
                      className="form-label small fw-semibold"
                    >
                      Gender
                    </label>
                    <select
                      id="gender"
                      name="gender"
                      className="form-select fs-6 rounded-3"
                      value={formData.gender}
                      onChange={handleChange}
                      required
                      disabled={saving}
                    >
                      <option value="">Select gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="col-12 col-md-6">
                    <label
                      htmlFor="profile-dob"
                      className="form-label small fw-semibold"
                    >
                      Date of birth (optional)
                    </label>
                    <input
                      id="profile-dob"
                      name="dob"
                      type="date"
                      className="form-control fs-6 rounded-3"
                      value={String(formData.dob || "").slice(0, 10)}
                      onChange={handleChange}
                      disabled={saving}
                    />
                  </div>
                </div>
              </section>

              <section className="py-3 py-sm-4 border-bottom">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <span
                    className="d-inline-flex align-items-center justify-content-center rounded-3 bg-success-subtle text-success flex-shrink-0 lh-1"
                    style={{ width: 36, height: 36 }}
                    aria-hidden="true"
                  >
                    <i className="fa-solid fa-location-dot fa-sm" />
                  </span>
                  <div>
                    <h2 className="h6 fw-bold mb-1">Location</h2>
                    <p className="small text-body-secondary mb-0">
                      Your country, state, and city.
                    </p>
                  </div>
                </div>
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label
                      htmlFor="country"
                      className="form-label small fw-semibold"
                    >
                      Country
                    </label>
                    <select
                      id="country"
                      name="country"
                      className="form-select fs-6 rounded-3"
                      value={formData.country}
                      onChange={handleChange}
                      required
                      disabled={saving}
                    >
                      <option value="">Select country</option>
                      {COUNTRY_SUGGESTIONS.map((country) => (
                        <option key={country.value} value={country.value}>
                          {country.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12 col-md-6">
                    <label
                      htmlFor="state"
                      className="form-label small fw-semibold"
                    >
                      State
                    </label>
                    {stateSuggestions.length ? (
                      <select
                        id="state"
                        name="state"
                        className="form-select fs-6 rounded-3"
                        value={formData.state}
                        onChange={handleChange}
                        required
                        disabled={saving}
                      >
                        <option value="">Select state</option>
                        {stateSuggestions.map((state) => (
                          <option key={state} value={state}>
                            {state}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="state"
                        name="state"
                        type="text"
                        autoComplete="address-level1"
                        className="form-control fs-6 rounded-3"
                        placeholder="Enter your state or province"
                        value={formData.state}
                        onChange={handleChange}
                        required
                        disabled={saving}
                      />
                    )}
                  </div>
                  <div className="col-12 col-md-6">
                    <label
                      htmlFor="city"
                      className="form-label small fw-semibold"
                    >
                      City
                    </label>
                    <input
                      id="city"
                      name="city"
                      type="text"
                      autoComplete="address-level2"
                      className="form-control fs-6 rounded-3"
                      placeholder="Enter your city"
                      value={formData.city}
                      onChange={handleChange}
                      required
                      disabled={saving}
                    />
                  </div>
                </div>
              </section>

              <section className="py-3 py-sm-4 border-bottom">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <span
                    className="d-inline-flex align-items-center justify-content-center rounded-3 bg-success-subtle text-success flex-shrink-0 lh-1"
                    style={{ width: 36, height: 36 }}
                    aria-hidden="true"
                  >
                    <i className="fa-regular fa-envelope fa-sm" />
                  </span>
                  <div>
                    <h2 className="h6 fw-bold mb-1">Contact Information</h2>
                    <p className="small text-body-secondary mb-0">
                      Used for account updates and alerts.
                    </p>
                  </div>
                </div>
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label
                      htmlFor="email"
                      className="form-label small fw-semibold"
                    >
                      Email Address
                      {formData.email && (
                        <span className="ms-2 small fw-semibold text-success">
                          <i
                            className="fa-solid fa-check me-1"
                            aria-hidden="true"
                          />
                          Verified
                        </span>
                      )}
                    </label>
                    <input
                      id="email"
                      type="email"
                      className="form-control fs-6 bg-body-tertiary text-body-secondary text-truncate rounded-3"
                      value={formData.email}
                      title={formData.email}
                      placeholder="Your registered email"
                      readOnly
                      aria-describedby="email-help"
                    />
                    <div id="email-help" className="form-text">
                      Your sign-in email can&apos;t be changed here.
                    </div>
                  </div>
                  <div className="col-12 col-md-6">
                    <label
                      htmlFor="mobile"
                      className="form-label small fw-semibold"
                    >
                      Mobile Number
                      {hasSavedMobile && (
                        <span className="ms-2 small fw-semibold text-success">
                          <i
                            className="fa-solid fa-check me-1"
                            aria-hidden="true"
                          />
                          Verified
                        </span>
                      )}
                    </label>
                    <div className="input-group">
                      <span className="input-group-text fs-6 fw-semibold bg-body-tertiary rounded-start-3">
                        +91
                      </span>
                      <input
                        id="mobile"
                        name="mobile"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        className="form-control fs-6 bg-body-tertiary rounded-end-3"
                        value={formData.mobile}
                        placeholder="Enter mobile number"
                        onChange={handleChange}
                        readOnly={hasSavedMobile}
                        disabled={saving || mobileBusy}
                        aria-describedby="mobile-help"
                      />
                    </div>
                    <div id="mobile-help" className="form-text">
                      {hasSavedMobile
                        ? "Your mobile number can't be changed here."
                        : "Add your 10-digit mobile number and verify it with OTP."}
                    </div>
                    {isGoogleUser && !hasSavedMobile && (
                      <div className="mt-3">
                        <button
                          type="button"
                          className="btn btn-outline-success btn-sm"
                          disabled={
                            mobileBusy ||
                            saving ||
                            formData.mobile.length !== 10
                          }
                          onClick={handleSendMobileOtp}
                        >
                          {mobileBusy
                            ? "Please wait..."
                            : mobileProof
                              ? "Resend OTP"
                              : "Send OTP"}
                        </button>
                        {mobileProof && (
                          <div className="mt-3">
                            <label
                              htmlFor="profile-mobile-otp"
                              className="form-label small"
                            >
                              Enter the 4-digit OTP
                            </label>
                            <div className="input-group">
                              <input
                                id="profile-mobile-otp"
                                className="form-control"
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                maxLength={4}
                                value={mobileOtp}
                                onChange={(event) =>
                                  setMobileOtp(
                                    event.target.value
                                      .replace(/\D/g, "")
                                      .slice(0, 4),
                                  )
                                }
                                disabled={mobileBusy}
                              />
                              <button
                                type="button"
                                className="btn btn-success"
                                disabled={mobileBusy || mobileOtp.length !== 4}
                                onClick={handleVerifyMobileOtp}
                              >
                                Verify OTP
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    {mobileMessage && (
                      <div className="small text-success mt-2" role="status">
                        {mobileMessage}
                      </div>
                    )}
                    {mobileError && (
                      <div className="small text-danger mt-2" role="alert">
                        {mobileError}
                      </div>
                    )}
                    {mobileError.includes("sign in with Google again") && (
                      <button
                        type="button"
                        className="btn btn-link btn-sm px-0"
                        data-open-login
                      >
                        Sign in again
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* Optional GST details */}
              <section className="py-3 border-bottom">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <span
                    className="d-inline-flex align-items-center justify-content-center rounded-3 bg-success-subtle text-success flex-shrink-0 lh-1"
                    style={{ width: 36, height: 36 }}
                    aria-hidden="true"
                  >
                    <i className="fa-solid fa-briefcase fa-sm" />
                  </span>
                  <div>
                    <h2 className="h6 fw-bold mb-1">Business Details</h2>
                    <p className="small text-body-secondary mb-2">
                      Add GST details if you have a GST-registered business.
                    </p>
                  </div>
                </div>
                <div className="row align-items-center g-0 mx-0 mb-2 border rounded-3 bg-body-tertiary p-2 p-sm-3">
                  <div className="col text-break">
                    <label
                      htmlFor="profile-has-gst"
                      className="form-label fw-semibold mb-1"
                    >
                      Have GST?
                    </label>
                    <p className="small text-body-secondary mb-0">
                      Enable this option to add your business GST details.
                    </p>
                  </div>
                  <div className="col-auto d-flex align-items-center">
                    <div className="form-switch d-flex justify-content-end ps-0">
                      <input
                        id="profile-has-gst"
                        name="hasGst"
                        type="checkbox"
                        className="form-check-input float-none m-0 flex-shrink-0"
                        role="switch"
                        checked={formData.hasGst}
                        style={
                          formData.hasGst
                            ? {
                                backgroundColor: "var(--bs-success)",
                                borderColor: "var(--bs-success)",
                              }
                            : undefined
                        }
                        onChange={(event) =>
                          setFormData((current) => ({
                            ...current,
                            hasGst: event.target.checked,
                          }))
                        }
                        disabled={saving}
                      />
                    </div>
                  </div>
                </div>
                {formData.hasGst && (
                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <label
                        htmlFor="gst-company-name"
                        className="form-label small fw-semibold"
                      >
                        GST Company Name
                      </label>
                      <input
                        id="gst-company-name"
                        name="gstCompanyName"
                        type="text"
                        className="form-control fs-6 rounded-3"
                        placeholder="Enter company name"
                        value={formData.gstCompanyName}
                        onChange={handleChange}
                        disabled={saving}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label
                        htmlFor="gst-number"
                        className="form-label small fw-semibold"
                      >
                        GST No.
                      </label>
                      <input
                        id="gst-number"
                        name="gstNumber"
                        type="text"
                        className="form-control fs-6 rounded-3 text-uppercase"
                        placeholder="Enter GST number"
                        value={formData.gstNumber}
                        onChange={handleChange}
                        disabled={saving}
                      />
                    </div>
                    <div className="col-12">
                      <label
                        htmlFor="gst-company-address"
                        className="form-label small fw-semibold"
                      >
                        GST Company Address
                      </label>
                      <textarea
                        id="gst-company-address"
                        name="gstCompanyAddress"
                        className="form-control fs-6 rounded-3"
                        rows={3}
                        placeholder="Enter registered company address"
                        value={formData.gstCompanyAddress}
                        onChange={handleChange}
                        disabled={saving}
                      />
                    </div>
                  </div>
                )}
              </section>

              {/* Buttons */}
              <div className="d-flex align-items-center justify-content-end gap-2 pt-3 pt-sm-4">
                <button
                  type="button"
                  className="btn btn-light border rounded-3 d-inline-flex align-items-center gap-2 text-nowrap"
                  onClick={handleReset}
                  disabled={saving || mobileBusy}
                >
                  <i className="fa-solid fa-xmark" aria-hidden="true" />
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-success rounded-3 d-inline-flex align-items-center gap-2 text-nowrap"
                  disabled={saving || mobileBusy}
                >
                  {saving ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm"
                        role="status"
                        aria-hidden="true"
                      />
                      Saving...
                    </>
                  ) : (
                    <>
                      Save Changes{" "}
                      <i
                        className="fa-solid fa-arrow-right"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}
