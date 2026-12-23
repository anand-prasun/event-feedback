# WIQ event feedback

One feedback form, many events. Everything that changes from event to event is in **`events.json`**. Saving a change to it on
`main` publishes the site by itself in about a minute (see the Actions tab). If a setting is wrong, publishing stops, says why,
and the live pages stay as they were.

Each event is at `https://event-feedback.wiqcapital.com/<link>/`. The event named in `home` also opens at the address without a link.

## Add an event

**1. Make the Google Form**, on one page, with the questions in the same order as in `events.json`:

| Question | Type in Google Forms |
|---|---|
| 1 to 3, the ratings | Linear scale, 1 to 5 |
| 4, favourite part | Short answer |
| 5, what could be better | Paragraph |
| 6, other thoughts | Paragraph, not required |

In its settings, turn off: collecting email addresses, limiting to 1 response, and restricting to people in WIQ. Publish it so that
anyone with the link can respond.

**2. Get the pre-filled link.** In the form: ⋮ → Pre-fill form. Answer question 1 with `1`, question 2 with `2`, and so on up to
`6`. Press Get link, then Copy link. Those numbers tell the site which field is which.

**3. Add the event** to `events` in `events.json`, with a comma between events:

```json
{
  "link": "investor-meet",
  "name": "WIQCapital investor meet",
  "colour": "maroon",
  "googleForm": "https://docs.google.com/forms/d/e/…/viewform?usp=pp_url&entry.…=1&entry.…=2…"
}
```

**4. Send one test response** and check that it arrives in the Google Form.

## Settings

| Setting | What it is |
|---|---|
| `home` | The `link` of the event that opens at the main address |
| `link` | The web address: small letters, numbers, hyphens. Do not change it once shared |
| `name` | Replaces `{event}` in the questions, and is the tab's title |
| `colour` | `green`, `maroon` or `blue` |
| `googleForm` | The pre-filled link |
| `questions` | Optional, inside an event: its own questions instead of the shared ones |
| `showPage` | Instead of `googleForm`: shows a form that lives at another address |

A question has a `type` (`rating`, `short`, `paragraph`, `yesno`), `required` (`true` or `false`), `text`, and `short` (its name while
it waits as a pill). A rating must be among the first five questions if it is a 1 to 5 scale in Google Forms, since it has to be
pre-filled with its own number.

## Good to know

- The page sends straight to Google, which does not let it read the reply. A lost connection is noticed; a Google Form that has been
  closed is not, and the guest still sees "Thank you". Remove an event from `events.json` when its form is closed.
- This repository is public. Do not put private links or guest details in it.
- To try it on a computer: `node build.mjs`, then `python3 -m http.server 8080 --directory dist`.
