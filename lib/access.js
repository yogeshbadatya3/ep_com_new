export const ACCESS_LEVELS = {
  public: "public",
  login: "login",
  premium: "premium"
};

export function getDemoViewer() {
  return {
    isLoggedIn: false,
    hasPremium: false
  };
}

export function canViewAccess(access, viewer) {
  if (access === ACCESS_LEVELS.premium) {
    return viewer.isLoggedIn && viewer.hasPremium;
  }

  if (access === ACCESS_LEVELS.login) {
    return viewer.isLoggedIn;
  }

  return true;
}

export function getAccessLabel(access) {
  const labels = {
    public: "Public",
    login: "Login required",
    premium: "Premium"
  };

  return labels[access] ?? labels.public;
}
