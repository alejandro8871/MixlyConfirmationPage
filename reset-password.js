"use strict";

if (window.top !== window.self) {
  document.documentElement.replaceChildren();
  throw new Error("Framed password reset blocked");
}
document.documentElement.classList.add("ready");

const SUPABASE_URL = "https://pjdebbqsehhpdsljnhcb.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_MkmXw1LFU46qm2GY5nwtAA_PwH39XQi";

const params = new URLSearchParams(location.hash.slice(1));
const accessToken = params.get("access_token");
const recoveryType = params.get("type");
const recoveryError = params.get("error_description");
history.replaceState(null, "", location.pathname + location.search);

const spanish = new URLSearchParams(location.search).get("lang") === "es" ||
  navigator.language.toLowerCase().startsWith("es");
const text = spanish
  ? {
      title: "Restablecer contraseña · Mixly",
      heading: "Crea una contraseña nueva",
      intro: "Elige una contraseña segura para tu cuenta de Mixly.",
      password: "Nueva contraseña",
      confirm: "Confirma la contraseña nueva",
      rules: ["8–128 caracteres", "Letras mayúsculas y minúsculas", "Al menos un número y un símbolo"],
      submit: "Actualizar contraseña",
      working: "Actualizando…",
      mismatch: "Las contraseñas no coinciden.",
      weak: "La contraseña no cumple todos los requisitos.",
      invalid: "Este enlace de recuperación no es válido o ya expiró. Solicita uno nuevo desde Mixly.",
      failed: "No pudimos actualizar la contraseña. Solicita un enlace nuevo e inténtalo otra vez.",
      successHeading: "Contraseña actualizada",
      successMessage: "Regresa a Mixly e inicia sesión con tu contraseña nueva.",
    }
  : {
      title: "Reset password · Mixly",
      heading: "Create a new password",
      intro: "Choose a strong password for your Mixly account.",
      password: "New password",
      confirm: "Confirm new password",
      rules: ["8–128 characters", "Uppercase and lowercase letters", "At least one number and one symbol"],
      submit: "Update password",
      working: "Updating…",
      mismatch: "The passwords do not match.",
      weak: "The password does not meet every requirement.",
      invalid: "This recovery link is invalid or has expired. Request a new one from Mixly.",
      failed: "We could not update the password. Request a new link and try again.",
      successHeading: "Password updated",
      successMessage: "Return to Mixly and sign in with your new password.",
    };

document.documentElement.lang = spanish ? "es" : "en";
document.title = text.title;
document.getElementById("heading").textContent = text.heading;
document.getElementById("intro").textContent = text.intro;
document.getElementById("password-label").textContent = text.password;
document.getElementById("confirm-label").textContent = text.confirm;
document.getElementById("rules").replaceChildren(...text.rules.map((rule) => {
  const item = document.createElement("li");
  item.textContent = rule;
  return item;
}));
document.getElementById("submit").textContent = text.submit;
document.getElementById("success-heading").textContent = text.successHeading;
document.getElementById("success-message").textContent = text.successMessage;

const form = document.getElementById("reset-form");
const submit = document.getElementById("submit");
const status = document.getElementById("status");

function showStatus(message, type = "error") {
  status.textContent = message;
  status.className = `status ${type}`;
}

function isStrongPassword(password) {
  return password.length >= 8 && password.length <= 128 &&
    /[a-z]/.test(password) && /[A-Z]/.test(password) &&
    /[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password);
}

if (recoveryError || recoveryType !== "recovery" || !accessToken) {
  form.querySelectorAll("input, button").forEach((element) => element.disabled = true);
  showStatus(text.invalid);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  status.textContent = "";
  const password = document.getElementById("password").value;
  const confirmation = document.getElementById("confirm-password").value;
  if (password !== confirmation) return showStatus(text.mismatch);
  if (!isStrongPassword(password)) return showStatus(text.weak);

  submit.disabled = true;
  submit.textContent = text.working;
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: "PUT",
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password }),
    });
    if (!response.ok) throw new Error("password update rejected");

    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${accessToken}`,
      },
    }).catch(() => undefined);

    document.getElementById("form-section").hidden = true;
    document.getElementById("success-section").hidden = false;
    showStatus("", "success");
  } catch (_error) {
    showStatus(text.failed);
    submit.disabled = false;
    submit.textContent = text.submit;
  }
});
