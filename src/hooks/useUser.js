import { useState } from "react";

// Reads who is logged in (login.html and signup.html save this in localStorage)
export function readUser() {
  try {
    const email = localStorage.getItem("beatboxUser");
    if (!email) return null;
    const acc = (JSON.parse(localStorage.getItem("beatboxAccounts")) || {})[email] || {};
    return { email, name: acc.name || email.split("@")[0], plan: acc.plan || "free" };
  } catch {
    return null;
  }
}

export default function useUser() {
  const [user] = useState(readUser);
  return user;
}

export function logout() {
  if (window.confirm("Do you want to log out of BeatBox?")) {
    localStorage.removeItem("beatboxUser");
    window.location.reload();
  }
}
