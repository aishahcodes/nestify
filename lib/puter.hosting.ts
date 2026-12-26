import puter from "@heyputer/puter.js";
import {
    HOSTING_CONFIG_KEY,
    createHostingSlug,
    isHostedUrl,
    imageUrlToPngBlob,
    fetchBlobFromUrl,
    getImageExtension,
    getHostedUrl,
} from "./utils";

export const getOrCreateHostingConfig= async (): Promise<HostingConfig | null> => {
    try {
        const existing = (await puter.kv.get(HOSTING_CONFIG_KEY)) as HostingConfig | null;

        if (existing?.subdomain) return { subdomain: existing.subdomain };

        const subdomain = createHostingSlug();
        const created = await puter.hosting.create(subdomain, '.');
        const record = { subdomain: created.subdomain };

        await puter.kv.set(HOSTING_CONFIG_KEY, record);

        return record;
    } catch (e) {
        console.warn(`Could not set up hosting: ${e}`);
        return null;
    }
   }

export const uploadImageToHosting = async ({ hosting, url, projectId, label }:
                                           StoreHostedImageParams): Promise<HostedAsset | null> => {
    if(!hosting || !url) return null;
    if(isHostedUrl(url)) return { url };

    try {
        const resolved = label === "rendered"
            ? await imageUrlToPngBlob(url)
                .then((blob) => blob ? { blob, contentType: 'image/png' }: null)
            : await fetchBlobFromUrl(url);

        if(!resolved) return null;

        const contentType = resolved.contentType || resolved.blob.type || '';
        const ext = getImageExtension(contentType, url);
        const dir = `projects/${projectId}`;
        const filePath = `${dir}/${label}.${ext}`;

        const uploadFile = new File([resolved.blob], `${label}.${ext}`, {
            type: contentType,
        });

        try {
            await puter.fs.mkdir(dir, { createMissingParents: true });
        } catch (e) {
            const info = await puter.fs.stat(dir).catch(() => null);
            if (!(info?.isDir || (info as any)?.is_dir)) throw e;
        }
        await puter.fs.write(filePath, uploadFile);

        const hostedUrl = getHostedUrl({ subdomain: hosting.subdomain }, filePath);
        return hostedUrl ? { url: hostedUrl } : null;
    } catch (e) {
        console.warn(`Failed to store hosted image: ${e}`);
        return null;
    }
 }