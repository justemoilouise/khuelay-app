import { emptyProfile, parseProfile, type Profile } from "@khuelay/core";

// The only file that knows where profiles are kept. Async so native storage can replace it later.
const KEY = "khuelay.profile";

export async function loadProfile(): Promise<Profile> {
  try {
    return parseProfile(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    // Storage can be blocked or hold something unreadable. Carry on without it.
    return emptyProfile();
  }
}

/** Returns false if the browser wouldn't save it. */
export async function saveProfile(profile: Profile): Promise<boolean> {
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}

export async function deleteProfile(): Promise<void> {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was saved if storage is blocked.
  }
}
