/* The questions of this event. build.mjs writes them into the page from events.json; change them there. */
const event = JSON.parse(document.getElementById('event').textContent);
export const QUESTIONS = event.questions;
export const FORM = event.form;
export const LIMIT = { short: 300, paragraph: 3000, yesno: 3000 };
