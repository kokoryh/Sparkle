import { Logger } from '@core/logger';
import { SegmentItem } from '@service/sponsor-block.service';

export function toBvid(avid: string | number | bigint): string {
    const XOR_CODE = 23442827791579n;
    const MAX_AID = 1n << 51n;
    const BASE = 58n;
    const data = 'FcwAPNKTMug3GV5Lj7EJnHpWsx4tb8haYeviqBz6rkCy12mUSDQX9RdoZf';
    const bytes = ['B', 'V', '1', '0', '0', '0', '0', '0', '0', '0', '0', '0'];
    let bvIndex = bytes.length - 1;
    let tmp = (MAX_AID | BigInt(avid)) ^ XOR_CODE;
    while (tmp > 0) {
        bytes[bvIndex] = data[Number(tmp % BigInt(BASE))];
        tmp = tmp / BASE;
        bvIndex -= 1;
    }
    [bytes[3], bytes[9]] = [bytes[9], bytes[3]];
    [bytes[4], bytes[7]] = [bytes[7], bytes[4]];
    return bytes.join('');
}

export function toAvid(bvid: string): number {
    const XOR_CODE = 23442827791579n;
    const MASK_CODE = 2251799813685247n;
    const BASE = 58n;
    const data = 'FcwAPNKTMug3GV5Lj7EJnHpWsx4tb8haYeviqBz6rkCy12mUSDQX9RdoZf';
    const bvidArr = Array.from(bvid);
    [bvidArr[3], bvidArr[9]] = [bvidArr[9], bvidArr[3]];
    [bvidArr[4], bvidArr[7]] = [bvidArr[7], bvidArr[4]];
    bvidArr.splice(0, 3);
    const tmp = bvidArr.reduce((pre, bvidChar) => pre * BASE + BigInt(data.indexOf(bvidChar)), 0n);
    return Number((tmp & MASK_CODE) ^ XOR_CODE);
}

export function parseSegments(body: string, roundBounds: boolean) {
    const items: SegmentItem[] = JSON.parse(body);

    if (items.length === 0) {
        return { segments: [], videoDuration: 0 };
    }

    const videoDuration = Math.floor(items[0].videoDuration) || 0;

    const filtered: [number, number][] = items
        .filter(item => item.actionType === 'skip')
        .map(item => (roundBounds ? [Math.floor(item.segment[0]), Math.ceil(item.segment[1])] : item.segment));

    if (filtered.length <= 1) {
        return { segments: filtered, videoDuration };
    }

    filtered.sort((a, b) => a[0] - b[0]);
    const merged: [number, number][] = [filtered[0]];
    for (let i = 1; i < filtered.length; i++) {
        const curr = filtered[i];
        const last = merged[merged.length - 1];
        if (curr[0] <= last[1]) {
            last[1] = Math.max(last[1], curr[1]);
        } else {
            merged.push(curr);
        }
    }

    return {
        segments: merged.filter(seg => seg[1] - seg[0] >= 5),
        videoDuration,
    };
}

export interface MediaOptimizer {
    optimizeMediaUri(uri: string, host: string): string;
    optimizeMediaResource(resource: MediaResource, host: string): void;
}

interface PlayerPreload {
    dash: {
        video: MediaResource[];
        audio: MediaResource[];
        dolby?: {
            audio?: MediaResource[];
        };
        solution?: Record<string, { video?: MediaResource[] }>;
    };
}

type MediaResource = { base_url: string; backup_url: string[] } | { baseUrl: string; backupUrl: string[] };

enum CdnType {
    MIRROR = 'MIRROR',
    PCDN = 'PCDN',
    OS = 'OS',
    MCDN = 'MCDN',
    MCDN_IMMUTABLE = 'MCDN_IMMUTABLE',
    UNKNOWN = 'UNKNOWN',
}

let cachedOptimizer: MediaOptimizer | undefined;

export function optimizeMediaUri(uri: string, host: string): string {
    cachedOptimizer ??= buildOptimizer();
    return cachedOptimizer.optimizeMediaUri(uri, host || 'upos-sz-mirrorcos.bilivideo.com');
}

export function optimizeMediaResource(resource: MediaResource, host: string): void {
    cachedOptimizer ??= buildOptimizer();
    cachedOptimizer.optimizeMediaResource(resource, host || 'upos-sz-mirrorcos.bilivideo.com');
}

function buildOptimizer() {
    const CDN_HOSTS = [
        'upos-sz-mirrorcos.bilivideo.com',
        'upos-sz-mirrorcosb.bilivideo.com',
        'upos-sz-mirrorcoso1.bilivideo.com',
        'upos-sz-mirrorali.bilivideo.com',
        'upos-sz-mirroralib.bilivideo.com',
        'upos-sz-mirroralio1.bilivideo.com',
    ];

    const P2P_HOSTS = ['upos-sz-mirror14b.bilivideo.com'];

    const P2P_HOST_SUFFIXES = ['.mountaintoys.cn'];

    const PCDN_OS = ['mcdn', '302ppio', 'bcache'];

    const MIRROR_REGEX =
        /^https?:\/\/(?:upos-\w+-(?!302)[^/]+|(?:upos|proxy)-tf-[^/]+)\.(?:bilivideo|akamaized)\.(?:com|net)\/upgcxcode/;

    const MCDN_REGEX =
        /^https?:\/\/(?:(?:\d{1,3}\.){3}\d{1,3}|[^/]+\.mcdn\.bilivideo\.(?:cn|com|net))(?::\d{1,5})?\/v\d\/resource/;

    const MIRROR_HOST_TO_REWRITE_REGEX = /^upos-\w+-mirror(?!cos|ali)/;

    const TYPE_PRIORITY: Record<CdnType, number> = {
        [CdnType.MIRROR]: 1,
        [CdnType.PCDN]: 2,
        [CdnType.OS]: 3,
        [CdnType.MCDN]: 4,
        [CdnType.MCDN_IMMUTABLE]: 5,
        [CdnType.UNKNOWN]: 6,
    };

    function classifyUrl(url: URL): CdnType {
        const hostname = url.hostname;
        const pathname = url.pathname;
        const href = url.href;
        if (pathname.startsWith('/upgcxcode/')) {
            const os = url.searchParams.get('os') || '';
            if (P2P_HOSTS.includes(hostname) || PCDN_OS.includes(os)) {
                return CdnType.PCDN;
            }
            if (MIRROR_REGEX.test(href)) {
                return hostname.includes('mirror') ? CdnType.MIRROR : CdnType.OS;
            }
            return CdnType.PCDN;
        }
        if (MCDN_REGEX.test(href)) {
            return CdnType.MCDN;
        }
        if (P2P_HOST_SUFFIXES.some(suffix => hostname.endsWith(suffix)) && pathname.startsWith('/v1/resource/')) {
            return CdnType.MCDN_IMMUTABLE;
        }
        Logger.info(`[Bilibili] Unknown CDN type, url: ${url}`);
        return CdnType.UNKNOWN;
    }

    function replaceHost(url: URL, host: string): string {
        url.protocol = 'http:';
        url.port = '';
        url.host = host;
        return url.href;
    }

    function proxyUrl(url: URL): string {
        const next = new URL('http://proxy-tf-all-ws.bilivideo.com/');
        next.searchParams.set('url', url.href);
        return next.href;
    }

    function rewriteUrl(url: URL, type: CdnType, host: string): string {
        if (type === CdnType.PCDN || (type === CdnType.MIRROR && MIRROR_HOST_TO_REWRITE_REGEX.test(url.hostname))) {
            return replaceHost(url, host);
        }
        if (type === CdnType.MCDN) {
            return proxyUrl(url);
        }
        return url.href;
    }

    function optimizeMediaResourceImpl(resource: MediaResource, host: string): void {
        const isSnake = 'base_url' in resource;
        const urls = isSnake ? [resource.base_url, ...resource.backup_url] : [resource.baseUrl, ...resource.backupUrl];
        const existingHosts = [host];
        let availableHosts: string[] | undefined;
        let mirrorLikeUrl: URL | undefined;
        const [baseUrl, ...backupUrl] = urls
            .map(original => {
                const url = new URL(original);
                const type = classifyUrl(url);
                if (type === CdnType.MIRROR || type === CdnType.PCDN) {
                    existingHosts.push(url.hostname);
                    mirrorLikeUrl = url;
                }
                return { url: rewriteUrl(url, type, host), type, priority: TYPE_PRIORITY[type] };
            })
            .sort((a, b) => a.priority - b.priority)
            .map(({ url, type }) => {
                if (type === CdnType.MCDN_IMMUTABLE) {
                    availableHosts ??= CDN_HOSTS.filter(item => !existingHosts.includes(item));
                    const nextHost = availableHosts.pop();
                    if (mirrorLikeUrl && nextHost) {
                        return replaceHost(mirrorLikeUrl, nextHost);
                    }
                }
                return url;
            });

        if (isSnake) {
            resource.base_url = baseUrl;
            resource.backup_url = backupUrl;
        } else {
            resource.baseUrl = baseUrl;
            resource.backupUrl = backupUrl;
        }
    }

    function parsePreload(url: URL): PlayerPreload | null {
        const preload = url.searchParams.get('player_preload');
        if (!preload) return null;
        try {
            return JSON.parse(preload);
        } catch {
            return null;
        }
    }

    function optimizeMediaUriImpl(uri: string, host: string): string {
        if (!uri?.startsWith('bilibili:') && !uri.startsWith('https://www.bilibili.com/bangumi/play/')) return uri;

        const url = new URL(uri);
        const preload = parsePreload(url);
        if (!preload?.dash) return uri;

        const { video, audio, dolby, solution } = preload.dash;
        if (Array.isArray(video)) {
            video.forEach(item => optimizeMediaResourceImpl(item, host));
        }
        if (Array.isArray(audio)) {
            audio.forEach(item => optimizeMediaResourceImpl(item, host));
        }
        if (Array.isArray(dolby?.audio)) {
            dolby.audio.forEach(item => optimizeMediaResourceImpl(item, host));
        }
        if (solution) {
            Object.values(solution).forEach(value => {
                if (Array.isArray(value?.video)) {
                    value.video.forEach(item => optimizeMediaResourceImpl(item, host));
                }
            });
        }

        url.searchParams.set('player_preload', JSON.stringify(preload));
        return url.href;
    }

    return {
        optimizeMediaUri: optimizeMediaUriImpl,
        optimizeMediaResource: optimizeMediaResourceImpl,
    };
}
