# DentisTree static website

Serve the repository root with a static web server such as VS Code Live Server, or publish it to static hosting. Opening the HTML files directly with `file://` can block the JSON requests that load workshops, clinic statistics and gallery photos. The site uses HTML, CSS and vanilla JavaScript with no build step.

## Pages CMS

The root [`.pages.yml`](.pages.yml) configures [Pages CMS](https://app.pagescms.org/github/ayrasoft-tech/dentistree_admin_trial). It edits `data/site.json`, `data/doctors.json`, `data/workshops.json` and `data/gallery.json`. The website loads those files through `js/cms.js`. No CMS API key or database is needed.

1. Publish the configuration, HTML, JavaScript and JSON changes together on the branch your host deploys. Select the same repository and branch in Pages CMS. There is no need to paste the configuration again once it is committed.
2. Open **Workshops → Workshop Cards** and expand a workshop. **Short Description** appears on the card. **Learn More Description** accepts formatted text, headings, lists and full web links. A blank field uses the short description. The popup title follows **Workshop Title**.
3. Leave **Direct Enquiry Link** blank to use the clinic WhatsApp number. A `wa.me` number without a message uses **Enquiry Subject** or the workshop title and the optional schedule. A link with its own message is preserved.
4. Save in Pages CMS. With automatic deployments enabled, check the corresponding deployment on your host. To troubleshoot, compare the published `/data/workshops.json` with the saved file on GitHub, then open **Learn More** on the site.

**Visible on Website** controls which cards the page displays. The JSON files and images are public even when a card is hidden. **Workshop Moments Photos** appears on the page once at least one photo has an image or Cloudinary URL.

### Our Doctors

Open **Our Doctors** in Pages CMS on the branch your host deploys.

- **Page Introduction** controls the breadcrumb, heading, italic text and opening paragraph.
- **Doctors & Team** lets you add, reorder, hide or remove doctors and assistants. Expand a name to edit the role, qualifications, specialties, biography and quote.
- Choose or upload a **Portrait** in the site image library. A Cloudinary URL takes priority. If it fails, the page tries the uploaded photo. Without a usable image, the profile displays as text.
- Keep `{{dentistsTrained}}` in a biography to show the number from **Home & Clinic Stats**. You can move or remove it like ordinary text.
- Enter **Appointment Button Text** to show a profile button. A blank link opens the Contact page. You can also use a full booking or WhatsApp URL. Leave the text blank to hide the button.
- **Appointment Section** controls the invitation at the bottom of the page. You can also switch off the entire section.

After saving and deploying, check `/doctors` and `/data/doctors.json`. The page uses JavaScript to display the profiles and offers a clinic contact link if the list is empty or unavailable. Navigation and the shared footer are separate from this editor.

## Clinic details

Edit `js/config.js` to add the clinic phone, email, WhatsApp number and Google Maps embed URL. To enable the optional form handoff, set `formHandoff` to `mailto` or `whatsapp` after configuring the matching contact value. Form details are only placed into a link for the visitor to open; this site does not store or send form entries.

## Before deployment

Check the domain in `sitemap.xml` and `robots.txt` and verify the clinic contact and map details in `js/config.js`. Add verified clinical gallery photography only when it is available and appropriately approved.

## Supplied images

- `images/optimized/clinicians.webp` is the supplied team portrait.
- `images/optimized/consultation.webp` is the supplied patient consultation photograph.
- The original supplied PNGs remain in `images/`.
- `dentistree_logo.png` is used for page logos; `dentistree_logo.svg` remains the favicon.

