# Cloudinary image setup

Product and customer profile images are hosted by Cloudinary; image bytes are not written to Firestore or Firebase Storage.

1. Create or select the Cloudinary account and note its cloud name.
2. Create an **unsigned upload preset** restricted to image formats and the `ali-mchele/products` and `ali-mchele/customers` folders.
3. Add the values to local `.env` or the relevant Vercel environment:

   ```env
   VITE_CLOUDINARY_CLOUD_NAME=
   VITE_CLOUDINARY_UPLOAD_PRESET=
   ```

4. The UI accepts image files up to 8 MB, uploads to the selected folder, and stores only the returned HTTPS URL in Firestore.

The cloud name and unsigned preset identifier are public client settings. Never expose a Cloudinary API secret or signed-upload credential in frontend code or a `VITE_*` variable. Restrict the preset in Cloudinary and monitor its free-plan usage. The current app replaces the stored image URL but does not delete the previous remote asset; do not add client-side deletion that requires an API secret.
