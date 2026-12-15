/* contact.js
   Front-end validation for the enquiry form.
   Nothing is sent anywhere: this is a front-end-only project. */

const form = document.getElementById("contact-form");
const successBox = document.getElementById("form-success");

const MIN_MESSAGE_LENGTH = 20;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Each function returns an error message, or "" if the value is fine.
const validators = {
  name(value) {
    return value.trim() === "" ? "Please enter your full name." : "";
  },
  email(value) {
    if (value.trim() === "") return "Please enter your email address.";
    return emailPattern.test(value.trim()) ? "" : "Please enter a valid email, such as name@example.com.";
  },
  subject(value) {
    return value.trim() === "" ? "Please enter a subject." : "";
  },
  message(value) {
    const length = value.trim().length;
    if (length === 0) return "Please write your message.";
    return length < MIN_MESSAGE_LENGTH
      ? `Your message needs at least ${MIN_MESSAGE_LENGTH} characters (currently ${length}).`
      : "";
  }
};

function checkField(field) {
  const error = validators[field.name](field.value);
  document.getElementById(`${field.name}-error`).textContent = error;
  field.classList.toggle("invalid", error !== "");
  field.setAttribute("aria-invalid", String(error !== ""));
  return error === "";
}

const fields = [...form.querySelectorAll("input, textarea")];

// Re-check a field as the visitor types, so errors disappear once fixed.
fields.forEach(field => {
  field.addEventListener("input", () => {
    if (field.classList.contains("invalid")) checkField(field);
    successBox.hidden = true;
  });
});

form.addEventListener("submit", event => {
  event.preventDefault();
  const results = fields.map(checkField);   // check every field, not just the first

  if (!results.every(Boolean)) {
    fields[results.indexOf(false)].focus();
    successBox.hidden = true;
    return;
  }
  form.reset();
  successBox.hidden = false;
  successBox.focus();
});
