import { createSlice } from "@reduxjs/toolkit";
import { googleLogout } from "@react-oauth/google";
import { getSessionUser, logoutApi } from "../services/auth-service";

const FRONTEND_CHECK_KEY = "ep-frontend-check";
const FRONTEND_USER_KEY = "ep-frontend-user";

function storeFrontendUser(user) {
  try {
    const isLoggedIn = Boolean(user);
    localStorage.setItem(FRONTEND_CHECK_KEY, String(isLoggedIn));
    if (isLoggedIn) {
      localStorage.setItem(FRONTEND_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(FRONTEND_USER_KEY);
    }
  } catch {
    // Storage can be unavailable in restricted browser contexts.
  }
}

const initialState = {
  user: null,
  isLoginDone: null,
  notice: null,
};

function createNotice(variant, message) {
  return { id: Date.now(), variant, message };
}

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    loginCompleted: (state, action) => {
      state.user = action.payload.user;
      state.isLoginDone = true;
      state.notice = createNotice("success", "Signed in successfully.");
    },
    profileUpdated: (state, action) => {
      if (state.isLoginDone) state.user = action.payload.user;
    },
    sessionRestored: (state, action) => {
      if (state.isLoginDone !== null) return;
      state.user = action.payload.user;
      state.isLoginDone = Boolean(action.payload.user);
    },
    logoutCompleted: () => ({
      user: null,
      isLoginDone: false,
      notice: createNotice("success", "You have been signed out."),
    }),
    noticeRequested: (state, action) => {
      state.notice = createNotice(
        action.payload?.variant || "success",
        action.payload?.message || "",
      );
    },
    noticeDismissed: (state) => {
      state.notice = null;
    },
  },
});

export const {
  loginCompleted,
  profileUpdated,
  sessionRestored,
  logoutCompleted,
  noticeRequested,
  noticeDismissed,
} = authSlice.actions;

export const selectAuth = (state) => state.auth;
export const selectIsLoginDone = (state) => state.auth.isLoginDone;
export const selectAuthNotice = (state) => state.auth.notice;

export const restoreSession = () => async (dispatch) => {
  try {
    if (localStorage.getItem(FRONTEND_CHECK_KEY) === "true") {
      const savedUser = JSON.parse(localStorage.getItem(FRONTEND_USER_KEY) || "null");
      if (savedUser && typeof savedUser === "object") {
        dispatch(sessionRestored({ user: savedUser }));
        return;
      }
    }
  } catch {
    // Ignore invalid or unavailable local profile data and restore the server session.
  }

  try {
    [
      "ep-auth-token",
      "ep-auth-user",
      "ep-auth-source",
      "ep-display-name",
      "ep-display-email",
    ].forEach((key) => localStorage.removeItem(key));
    const user = await getSessionUser();
    if (!user) storeFrontendUser(null);
    dispatch(sessionRestored({ user }));
  } catch {
    storeFrontendUser(null);
    dispatch(sessionRestored({ user: null }));
  }
};

export const completeLogin = (user) => (dispatch) => {
  const profile = user || {};
  storeFrontendUser(profile);
  dispatch(loginCompleted({ user: profile }));
};

export const updateStoredProfile = (user) => (dispatch, getState) => {
  if (!getState().auth.isLoginDone) return;
  storeFrontendUser(user);
  dispatch(profileUpdated({ user }));
};

export const completeLogout = () => async (dispatch) => {
  // Stop Google One Tap's auto_select from signing the user straight back in.
  googleLogout();
  storeFrontendUser(null);
  dispatch(logoutCompleted());
  try {
    await logoutApi();
  } catch {
    // The client is signed out even if the server cleanup request fails.
  }
};

export default authSlice.reducer;
