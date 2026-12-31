# At Midnight · New Year 2027

A responsive, editable photo story inspired by a vintage subway invitation. The skyline, train, invitation, film, laptop, handwritten chapter, photo prints, player and letter are separate elements.

## Use it on your phone

1. Open [the editor](https://new-year-love-link.vercel.app/?edit). Tap a photograph or **Edit story**.
2. **Text** changes the invitation, note and letter. **Collage** replaces the skyline, train, illustration, film photos, laptop image, keyboard and other details. Choose an image or reuse a gallery photo.
3. **Gallery** accepts multiple photos. Select a thumbnail to move, replace, crop, filter, caption or decorate it. Tap **Mix frames & stickers** to style all the prints.
4. **Design** changes the background, ink, paper, wallpaper, fonts, section visibility and spacing. Upload a TTF, OTF, WOFF or WOFF2 up to 3 MB that you have permission to publish.
5. **Music** accepts a local audio file up to 20 MB, a direct HTTPS audio URL, a YouTube link or a Spotify share link. Other sites open in a new tab. Use the player arrows to switch photos. Streaming providers can require a second tap, sign-in or a preview depending on the track. Use a standard open.spotify.com link if the short link opens externally.
6. **Preview** shows the visitor experience. Drafts autosave in this browser. **Publish → Save draft to file** gives you a portable JSON backup including local photos. Keep that file safe.
7. Enter the editor password in **Publish**. **Publish to main website** updates the [main site](https://new-year-love-link.vercel.app/). **Create a new gift link** makes an independent copy at a new address. Use **Copy** or **Share** to send the result. People opening gift links see no editor. Only someone with the editor password can publish.

Published assets and gift links are public. Use only photos, music and fonts you want to share and have permission to publish. Replacing a homepage does not delete earlier gifts or uploaded assets. To remove them, delete the relevant objects in your Vercel Blob store. Passwords are checked by the server and excluded from saved drafts and backups.

## Files and deployment

- `index.html`, `story.css`, `story.js` and `editor.js` run directly in the browser. The editable defaults are in `defaults()` in `story.js`. The legacy `data.js` import is optional.
- `assets/` contains the local artwork, example portraits, fonts and an original instrumental. Font licenses are included.
- `api/gift.js` is the Vercel function. Existing gift IDs and older drafts can still be opened. Uploaded audio larger than a single request is split and reassembled for playback.
- This project uses Vercel’s static hosting and Node.js functions. No frontend build step is required.

### Deploy another copy from a phone

1. Extract the ZIP. Create a GitHub repository and upload the contents, preserving the `api` and `assets` folders. The repository root must contain `index.html` and `package.json`. Use desktop mode in the phone browser if folder selection is unavailable.
2. Import the repository into Vercel. Choose **Other** and leave the build command and output directory at their defaults.
3. In project settings add a strong production environment variable named `EDIT_KEY`. Keep the value out of source control. Connect a public Vercel Blob store to the project so Vercel supplies `BLOB_READ_WRITE_TOKEN`. Redeploy after changing settings.
4. Visit your new deployment with `/?edit` at the end of the domain. The editor generates share links using the current domain.

On a plain static host you can preview the story, edit a local draft and export backups. Public publishing requires the Vercel function, the two environment variables and a connected Blob store.
