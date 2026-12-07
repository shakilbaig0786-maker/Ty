import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { supabaseConfig } from "./supabase-config.js";

const configured = supabaseConfig.url.startsWith("https://") && supabaseConfig.anonKey && !supabaseConfig.anonKey.includes("YOUR_");
const authScreen = document.getElementById("authScreen");
const policyGate = document.getElementById("policyGate");
const status = document.getElementById("authStatus");
const policyStatus = document.getElementById("policyStatus");
let supabase, busy = false, emailMode = "login";
function showStatus(el, message, error=false) { el.textContent = message; el.classList.toggle("error", error); }
function showApp() { document.body.classList.remove("auth-locked"); authScreen.hidden = true; policyGate.hidden = true; }
function lockApp() { document.body.classList.add("auth-locked"); authScreen.hidden = false; policyGate.hidden = true; }
function explainError(error) {
  const m = error?.message || "Something went wrong. Please try again.";
  if (/invalid login credentials/i.test(m)) return "Email or password is incorrect.";
  if (/already registered|already been registered/i.test(m)) return "This email is already registered. Please log in.";
  if (/password.*(weak|least|short)/i.test(m)) return "Please use a stronger password (at least 6 characters).";
  if (/phone.*(provider|disabled)|sms.*provider/i.test(m)) return "Phone login is not fully configured yet. Set up an SMS provider in Supabase Auth settings.";
  return m;
}
async function currentUser() { const { data, error } = await supabase.auth.getUser(); if (error) throw error; return data.user; }
async function checkPolicy(user) {
  const { data, error } = await supabase.from("customer_policy_acceptances").select("policy_version").eq("user_id", user.id).maybeSingle();
  if (error) throw error;
  return data?.policy_version === "2026-12-07-v1";
}
async function refreshSession() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) { lockApp(); return; }
  authScreen.hidden = true; policyGate.hidden = false; document.body.classList.add("auth-locked");
  try { if (await checkPolicy(session.user)) showApp(); }
  catch (e) { showStatus(policyStatus, "Could not verify policy acceptance. Check that you ran the Supabase SQL setup file.", true); }
}
if (!configured) {
  lockApp();
  showStatus(status, "Supabase setup required: add your Project URL and anon/public key to supabase-config.js.", true);
} else {
  supabase = createClient(supabaseConfig.url, supabaseConfig.anonKey);
  lockApp();
  document.getElementById("emailModeToggle").addEventListener("click", () => {
    emailMode = emailMode === "login" ? "signup" : "login";
    document.getElementById("emailSubmit").textContent = emailMode === "login" ? "Login" : "Create account";
    document.getElementById("emailModeToggle").textContent = emailMode === "login" ? "New customer? Create account" : "Already registered? Login";
    document.getElementById("authPassword").autocomplete = emailMode === "login" ? "current-password" : "new-password";
  });
  document.getElementById("emailAuthForm").addEventListener("submit", async e => {
    e.preventDefault(); if (busy) return; busy = true;
    const btn = document.getElementById("emailSubmit"); btn.disabled = true; showStatus(status, "Please wait…");
    const email = document.getElementById("authEmail").value.trim(); const password = document.getElementById("authPassword").value;
    try {
      const result = emailMode === "signup"
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (emailMode === "signup" && !result.data.session) showStatus(status, "Account created. Check your email to confirm, then log in.");
      else await refreshSession();
    } catch (err) { showStatus(status, explainError(err), true); }
    finally { busy = false; btn.disabled = false; }
  });
  document.getElementById("policyAccept").addEventListener("change", e => { document.getElementById("acceptPolicy").disabled = !e.target.checked; });
  document.getElementById("acceptPolicy").addEventListener("click", async () => {
    let user; try { user = await currentUser(); } catch (e) { showStatus(policyStatus, explainError(e), true); return; }
    if (!user || !document.getElementById("policyAccept").checked) return;
    const btn = document.getElementById("acceptPolicy"); btn.disabled = true; showStatus(policyStatus, "Saving your acceptance…");
    const { error } = await supabase.from("customer_policy_acceptances").upsert({ user_id: user.id, policy_version: "2026-12-07-v1", accepted: true, accepted_at: new Date().toISOString(), method: "email", email: user.email || null }, { onConflict: "user_id" });
    if (error) { showStatus(policyStatus, "Could not save acceptance. " + explainError(error), true); btn.disabled = false; }
    else showApp();
  });
  document.getElementById("signOutFromPolicy").addEventListener("click", async () => { await supabase.auth.signOut(); lockApp(); });
  refreshSession();
}

// Existing storefront interactions
const year = document.getElementById("year"); if (year) year.textContent = new Date().getFullYear();
const menuButton = document.getElementById("menuBtn");
const nav = document.querySelector(".main-nav");
if (menuButton && nav) {
  menuButton.onclick = () => { const open = nav.classList.toggle("mobile-open"); menuButton.setAttribute("aria-expanded", String(open)); };
  nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => { nav.classList.remove("mobile-open"); menuButton.setAttribute("aria-expanded", "false"); }));
}
const type = document.getElementById("customType"), size = document.getElementById("customSize"), color = document.getElementById("customColor");
const otherWrap = document.getElementById("otherGarmentWrap"), otherGarment = document.getElementById("otherGarment");
const previewTitle = document.getElementById("previewTitle"), previewDetails = document.getElementById("previewDetails"), previewSwatch = document.getElementById("previewSwatch");
function updatePreview() {
  const isOther = type.value.trim().toLowerCase() === "other";
  const garment = isOther ? (otherGarment.value.trim() || "Other garment") : (type.value || "Your custom garment");
  otherWrap.hidden = !isOther; otherGarment.required = isOther;
  const garmentSize = size.value || "size not selected", garmentColor = color.value.trim() || "color not selected";
  previewTitle.textContent = garment; previewDetails.textContent = `${garmentSize} · ${garmentColor}`;
  const safeColor = /^#[0-9a-f]{3,8}$/i.test(garmentColor) ? garmentColor : garmentColor.toLowerCase();
  previewSwatch.style.backgroundColor = safeColor; previewSwatch.title = `Selected color: ${garmentColor}`;
}
[type,size,color,otherGarment].forEach(el => el.addEventListener("input", updatePreview)); updatePreview();
document.getElementById("customizerForm").addEventListener("submit", e => {
  e.preventDefault();
  const garment = type.value.trim().toLowerCase() === "other" ? otherGarment.value.trim() : type.value.trim();
  const garmentSize = size.value, garmentColor = color.value.trim();
  const design = document.getElementById("customDesign").value.trim() || "No additional design details";
  const quantity = document.getElementById("customQuantity").value;
  const materialText = "I will provide my own cloth. Mirza Cloths does not supply cloth.";
  const file = document.getElementById("designImage").files[0];
  let message = `Hello Mirza Cloths, I would like a custom clothing quote.\nGarment: ${garment}\nSize: ${garmentSize}${garmentSize === "Custom size" ? " (please take my measurements here on WhatsApp)" : ""}\nColor: ${garmentColor}\nCloth: ${materialText}\nQuantity: ${quantity}\nDesign/details: ${design}`;
  if (file) message += `\nReference image: ${file.name} (I'll attach it in this chat)`;
  document.getElementById("customMessage").textContent = "Opening WhatsApp. If you selected a reference image, attach it in the chat before sending.";
  window.open(`https://wa.me/918976138535?text=${encodeURIComponent(message)}`, "_blank", "noopener");
});
