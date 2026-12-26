import puter from "@heyputer/puter.js";
import { getOrCreateHostingConfig, uploadImageToHosting } from "./puter.hosting";
import {isHostedUrl} from "./utils";

const projectKey = (projectId: string) => `nestify_project_${projectId}`;

export const signIn = async () => await puter.auth.signIn();

export const signOut = () => puter.auth.signOut();

export const getCurrentUser = async () => {
    try {
        return await puter.auth.getUser();
    } catch {
        return null;
    }
}

export const createProject = async ({ item }: CreateProjectParams):
    Promise<DesignItem | null | undefined> => {
    const projectId = item.id;

    const hosting = await getOrCreateHostingConfig();

    const hostedSource = projectId ?
        await uploadImageToHosting({ hosting, url: item.sourceImage, projectId,
            label: 'source', }) : null;

    const hostedRender = projectId && item.renderedImage ?
        await uploadImageToHosting({ hosting, url: item.renderedImage, projectId,
            label: 'rendered', }) : null;

    const resolvedSource = hostedSource?.url || (isHostedUrl(item.sourceImage)
            ? item.sourceImage
            : ''
    );

    if(!resolvedSource) {
        console.warn('Failed to host source image, skipping save.')
        return null;
    }

    const resolvedRender = hostedRender?.url
        ? hostedRender?.url
        : item.renderedImage && isHostedUrl(item.renderedImage)
            ? item.renderedImage
            : undefined;

    const {
        sourcePath: _sourcePath,
        renderedPath: _renderedPath,
        publicPath: _publicPath,
        ...rest
    } = item;

    const payload = {
        ...rest,
        sourceImage: resolvedSource,
        renderedImage: resolvedRender,
    }

    try {
        const stored = await puter.kv.set(projectKey(projectId), payload);
        if (!stored) return null;

        return payload;
    } catch (e) {
        console.log('Failed to save project', e)
        return null;
    }
}

export const getProject = async (projectId: string): Promise<DesignItem | null> => {
    try {
        const project = await puter.kv.get(projectKey(projectId)) as DesignItem | null;
        if (!project || project.id !== projectId || typeof project.sourceImage !== "string") {
            return null;
        }

        return project;
    } catch (e) {
        console.warn('Failed to load project', e);
        return null;
    }
}