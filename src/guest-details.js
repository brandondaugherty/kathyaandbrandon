// Static markup inserted only after a personalized link is validated.
export const venue = `<a id="venue-map" data-location="Casa Seminario 12, Centro Histórico, Ciudad de México, México" href="https://www.google.com/maps/search/?api=1&amp;query=Casa+Seminario+12+Centro+Historico+Ciudad+de+Mexico" target="_blank" rel="noopener noreferrer">Seminario 12</a><br>`

export const controls = `<details class="calendar-picker">
  <summary id="calendar">Add to calendar</summary>
  <div class="calendar-links">
    <a id="apple" href="/save-the-date-en.ics">Apple Calendar</a>
    <a id="google" target="_blank" rel="noopener noreferrer" hidden>Google Calendar</a>
    <a id="outlook" target="_blank" rel="noopener noreferrer" hidden>Outlook</a>
    <a id="download" href="/save-the-date-en.ics" download>Download calendar file</a>
  </div>
</details>
<details class="household" hidden><summary data-copy="share">Share household details</summary><section class="household-section" aria-labelledby="form-title">
<div class="form-intro"><p class="form-kicker" data-copy="kicker">A LITTLE NOTE BEFORE THE BIG DAY</p>
<h3 id="form-title" data-copy="heading">Where should we send your invitation?</h3>
<p data-copy="intro">Please fill out your household’s details below so we can mail your invitation.</p>
<p class="form-note" data-copy="one">One submission per household. We’ll collect RSVPs closer to the wedding.</p></div>
<noscript><p>Please enable JavaScript to send your household details securely.</p></noscript><form id="household-form" method="post" action="/api/households">
<p class="required-note" data-copy="required">Fields marked * are required.</p>
<fieldset><legend data-copy="household">Your household</legend>
<label for="full-name" data-copy="name">Your full name *</label><input id="full-name" name="fullName" autocomplete="name" required maxlength="120">
<label for="email" data-copy="email">Email address *</label><input id="email" name="email" type="email" autocomplete="email" required maxlength="254">
<div id="guests" hidden><div></div><button type="button"></button></div></fieldset>
<fieldset><legend data-copy="address">Your mailing address</legend>
<label for="country" data-copy="country">Country *</label><input id="country" name="country" autocomplete="country-name" required maxlength="100">
<label for="street" data-copy="street">Street address *</label><input id="street" name="street" autocomplete="address-line1" required maxlength="200">
<label for="apartment" data-copy="apartment">Apartment, suite, etc. (optional)</label><input id="apartment" name="apartment" autocomplete="address-line2" maxlength="120">
<label for="city-field" data-copy="cityLabel">City / town *</label><input id="city-field" name="city" autocomplete="address-level2" required maxlength="100">
<div class="field-pair"><div><label for="region" data-copy="region">State / province / region</label><input id="region" name="region" autocomplete="address-level1" maxlength="100"></div>
<div><label for="postal" data-copy="postal">Postal code</label><input id="postal" name="postal" autocomplete="postal-code" maxlength="24"></div></div>
</fieldset>
<fieldset><legend data-copy="notes">Dietary needs & other notes</legend>
<label for="diet" data-copy="diet">Dietary restrictions or food allergies (optional)</label><p class="field-hint" id="diet-hint" data-copy="dietHint">Include each person’s name and their dietary needs. You can update these when you RSVP.</p>
<textarea id="diet" name="diet" rows="3" aria-describedby="diet-hint" maxlength="1500"></textarea>
<label for="other" data-copy="other">Anything else we should know? (optional)</label><textarea id="other" name="other" rows="3" maxlength="1500"></textarea></fieldset>
<p class="preview-note" data-copy="previewNote">Your details will only be available to the wedding organizers. This is not an RSVP.</p>
<div hidden aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div><p id="form-error" role="alert" hidden></p><button class="submit-household" type="submit" data-copy="submit">Send household details</button>
</form>
<div id="form-success" class="form-success" hidden tabindex="-1" role="status"><img src="/envelope/art/botanical-seal.webp" width="62" height="62" alt=""><h3 id="thanks">Thank you!</h3><p data-copy="success">Your household details have been saved. We can’t wait to celebrate with you in Mexico City!</p><p data-copy="correct">Need to make a change? Just message Kathya or Brandon.</p><p class="signature">Con amor, Kathya &amp; Brandon</p></div>
</section></details>`
