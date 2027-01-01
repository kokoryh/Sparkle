import { PlayViewUniteReply } from '@proto/bilibili/app/playerunite/v1/player';
import { PlayViewReply, VideoInfo } from '@proto/bilibili/app/playurl/v1/playurl';
import { PlayViewReply as PgcPlayViewReply } from '@proto/bilibili/pgc/gateway/player/v2/playurl';
import {
    ViewReply,
    AIRelateAsyncReply,
    RelatesFeedReply,
    ViewProgressReq,
    ViewProgressReply,
    Module,
    ModuleType,
    RelateCard,
    RelateCardType,
    Chronos,
} from '@proto/bilibili/app/viewunite/v1/view';
import {
    ViewReply as IpadViewReply,
    RelatesFeedReply as IpadRelatesFeedReply,
    ViewProgressReply as IpadViewProgressReply,
    Relate,
} from '@proto/bilibili/app/view/v1/view';
import {
    DynAllReply,
    DynAllPersonalReply,
    DynVideoReply,
    DynVideoPersonalReply,
    DynamicItem,
    DynamicType,
} from '@proto/bilibili/app/dynamic/v2/dynamic';
import { PopularReply } from '@proto/bilibili/app/show/popular/v1/popular';
import {
    DmViewReply,
    DmSegMobileReq,
    DmSegMobileReply,
    DanmakuElem,
    DmColorfulType,
} from '@proto/bilibili/community/service/dm/v1/dm';
import { MainListReply, Type } from '@proto/bilibili/main/community/reply/v1/reply';
import { SearchAllResponse } from '@proto/bilibili/polymer/app/search/v1/search';
import { CursorV2Reply } from '@proto/bilibili/app/interface/v1/history';
import { Stream, VodInfo } from '@proto/bilibili/playershared/playershared';
import { Context } from '@core/context';
import { Logger } from '@core/logger';
import { exit } from '@core/process';
import { fetchSkipSegments } from '@service/sponsor-block.service';
import { getDevice, ungzip } from '@/utils';
import { createMergedPoints, optimizeMediaResource, optimizeMediaUri, parseSegments, toBvid } from '@utils/bilibili';
import { Middleware, State } from './middleware';

export const handlePlayViewUniteReply: Middleware = (ctx, next) => {
    const message = PlayViewUniteReply.fromBinary(ctx.response.bodyBytes);
    if (message.viewInfo) message.viewInfo.promptBar = undefined;
    if (message.playArcConf?.arcConfs) {
        Object.values(message.playArcConf.arcConfs).forEach(item => {
            if (item.isSupport && item.disabled) {
                item.disabled = false;
                item.extraContent = undefined;
                item.unsupportScene.length = 0;
            }
        });
    }
    if (ctx.argument.optimizeCdn && message.vodInfo) {
        handleVodInfo(message.vodInfo, ctx.argument.cdnHost);
    }
    ctx.response.bodyBytes = PlayViewUniteReply.toBinary(message);
    return next();
};

export const handlePlayViewReply: Middleware = (ctx, next) => {
    const message = PlayViewReply.fromBinary(ctx.response.bodyBytes);
    const { backgroundPlayConf, castConf } = message.playArc || {};
    [backgroundPlayConf, castConf].forEach(arcConf => {
        if (arcConf && (!arcConf.isSupport || arcConf.disabled)) {
            arcConf.isSupport = true;
            arcConf.disabled = false;
            arcConf.extraContent = undefined;
            arcConf.unsupportScene.length = 0;
        }
    });
    if (ctx.argument.optimizeCdn && message.videoInfo) {
        handleVodInfo(message.videoInfo, ctx.argument.cdnHost);
    }
    ctx.response.bodyBytes = PlayViewReply.toBinary(message);
    return next();
};

export const handlePgcPlayViewReply: Middleware = (ctx, next) => {
    const message = PgcPlayViewReply.fromBinary(ctx.response.bodyBytes);
    if (message.viewInfo) message.viewInfo.tryWatchPromptBar = undefined;
    if (message.playExtConf?.castTips) {
        message.playExtConf.castTips = { code: 0, message: '' };
    }
    if (ctx.argument.optimizeCdn && message.videoInfo) {
        handleVodInfo(message.videoInfo, ctx.argument.cdnHost);
    }
    ctx.response.bodyBytes = PgcPlayViewReply.toBinary(message);
    return next();
};

function handleVodInfo(vodInfo: VodInfo | VideoInfo, host: string): void {
    vodInfo.dashAudio.forEach(item => optimizeMediaResource(item, host));
    handleStreamList(vodInfo.streamList, host);
    if (vodInfo.dolby) {
        vodInfo.dolby.audio.forEach(item => optimizeMediaResource(item, host));
    }
    if (vodInfo.lossLessItem?.audio) {
        optimizeMediaResource(vodInfo.lossLessItem.audio, host);
    }
    if ('solution' in vodInfo) {
        Object.values(vodInfo.solution).forEach(value => {
            handleStreamList(value.streamList, host);
        });
    }
}

function handleStreamList(streamList: Stream[], host: string): void {
    streamList.forEach(item => {
        if (item.content.oneofKind === 'dashVideo') {
            optimizeMediaResource(item.content.dashVideo, host);
        }
        if (item.content.oneofKind === 'segmentVideo') {
            item.content.segmentVideo.segment.forEach(item => optimizeMediaResource(item, host));
        }
        if (item.content.oneofKind === 'multiDashVideo') {
            item.content.multiDashVideo.dashVideos.forEach(item => optimizeMediaResource(item, host));
        }
    });
}

export const handleViewReply: Middleware = (ctx, next) => {
    const message = ViewReply.fromBinary(ctx.response.bodyBytes);
    message.cm = undefined;
    if (message.reqUser) message.reqUser.elecPlusBtn = undefined;
    message.tab?.tabModule.forEach(tabModule => {
        if (tabModule.tab.oneofKind !== 'introduction') return;
        tabModule.tab.introduction.modules = handleViewModules(
            tabModule.tab.introduction.modules,
            ctx.argument.optimizeCdn,
            ctx.argument.cdnHost
        );
    });
    ctx.response.bodyBytes = ViewReply.toBinary(message);
    return next();
};

export const handleAIRelateAsyncReply: Middleware = (ctx, next) => {
    const message = AIRelateAsyncReply.fromBinary(ctx.response.bodyBytes);
    message.cm = undefined;
    if (message.module) {
        message.module.modules = handleViewModules(
            message.module.modules,
            ctx.argument.optimizeCdn,
            ctx.argument.cdnHost
        );
    }
    ctx.response.bodyBytes = AIRelateAsyncReply.toBinary(message);
    return next();
};

export const handleRelatesFeedReply: Middleware = (ctx, next) => {
    const message = RelatesFeedReply.fromBinary(ctx.response.bodyBytes);
    message.relates = handleRelateCard(message.relates, ctx.argument.optimizeCdn, ctx.argument.cdnHost);
    ctx.response.bodyBytes = RelatesFeedReply.toBinary(message);
    return next();
};

function handleViewModules(modules: Module[], optimizeCdn: boolean, host: string) {
    const excludeTypes = [
        ModuleType.ACTIVITY,
        ModuleType.PAY_BAR,
        ModuleType.SPECIALTAG,
        ModuleType.MERCHANDISE,
        ModuleType.VIDEO_MENTIONS,
    ];
    return modules.filter((module: Module) => {
        if (excludeTypes.includes(module.type)) {
            return false;
        }
        if (module.type === ModuleType.UGC_HEADLINE && module.data.oneofKind === 'headLine') {
            module.data.headLine.label = undefined;
        } else if (module.type === ModuleType.RELATED_RECOMMEND && module.data.oneofKind === 'relates') {
            module.data.relates.cards = handleRelateCard(module.data.relates.cards, optimizeCdn, host);
        }
        return true;
    });
}

function handleRelateCard(cards: RelateCard[], optimizeCdn: boolean, host: string): RelateCard[] {
    const excludeTypes = [
        RelateCardType.GAME,
        RelateCardType.CM_TYPE,
        RelateCardType.LIVE,
        RelateCardType.AI_RECOMMEND,
        RelateCardType.COURSE,
    ];
    return cards.filter((card: RelateCard) => {
        if (excludeTypes.includes(card.relateCardType) || card.cmStock.length || card.basicInfo?.uniqueId) {
            return false;
        }
        if (optimizeCdn && card.basicInfo) {
            card.basicInfo.uri = optimizeMediaUri(card.basicInfo.uri, host);
        }
        return true;
    });
}

export const handleViewProgressReq: Middleware = async (ctx, next) => {
    if (ctx.state.isDanmakuAirborneEffective) {
        await fetchBilibili(ctx, 1);
        return next();
    }
    const body = ctx.request.bodyBytes;
    const data = body[0] ? ungzip(body.subarray(5)) : body.subarray(5);
    const message = ViewProgressReq.fromBinary(data);
    const { aid, cid } = message;
    const videoId = toBvid(aid);
    await Promise.all([fetchBilibili(ctx, 1), fetchSponsorBlock(ctx, videoId, cid)]);
    return next();
};

export const handleViewProgressReply: Middleware = (ctx, next) => {
    const message = ViewProgressReply.fromBinary(ctx.response.bodyBytes);
    message.dm = undefined;
    if (ctx.argument.bsb) {
        if (ctx.state.isDanmakuAirborneEffective && message.chronos) {
            handleChronos(message.chronos, ctx.state.biliVariant);
        }
        if (ctx.state.segments && ctx.state.videoDuration) {
            if (!message.videoGuide) {
                message.videoGuide = {};
            }
            if (!message.videoGuide.videoPoint) {
                message.videoGuide.videoPoint = { points: [], pointPermanent: true };
            }
            message.videoGuide.videoPoint.points = createMergedPoints(
                message.videoGuide.videoPoint.points,
                ctx.state.segments,
                ctx.state.videoDuration
            );
            message.videoGuide.videoPoint.pointPermanent = true;
        }
    }
    ctx.response.bodyBytes = ViewProgressReply.toBinary(message);
    return next();
};

export const handleIpadViewReply: Middleware = (ctx, next) => {
    const message = IpadViewReply.fromBinary(ctx.response.bodyBytes);
    message.label = undefined;
    message.cmIpad = undefined;
    message.cmConfig = undefined;
    if (message.reqUser) message.reqUser.elecPlusBtn = undefined;
    message.cms.length = 0;
    message.specialCellNew.length = 0;
    message.relates = handleRelates(message.relates, ctx.argument.optimizeCdn, ctx.argument.cdnHost);
    ctx.response.bodyBytes = IpadViewReply.toBinary(message);
    return next();
};

export const handleIpadRelatesFeedReply: Middleware = (ctx, next) => {
    const message = IpadRelatesFeedReply.fromBinary(ctx.response.bodyBytes);
    message.list = handleRelates(message.list, ctx.argument.optimizeCdn, ctx.argument.cdnHost);
    ctx.response.bodyBytes = IpadRelatesFeedReply.toBinary(message);
    return next();
};

function handleRelates(relates: Relate[], optimizeCdn: boolean, host: string) {
    return relates.filter(item => {
        if (item.cm.length) {
            return false;
        }
        if (optimizeCdn) {
            item.uri = optimizeMediaUri(item.uri, host);
        }
        return true;
    });
}

export const handleIpadViewProgressReply: Middleware = (ctx, next) => {
    const message = IpadViewProgressReply.fromBinary(ctx.response.bodyBytes);
    message.videoGuide = undefined;
    if (ctx.argument.bsb) {
        if (ctx.state.isDanmakuAirborneEffective && message.chronos) {
            handleChronos(message.chronos, ctx.state.biliVariant);
        }
        if (ctx.state.segments && ctx.state.videoDuration) {
            message.points = createMergedPoints(message.points, ctx.state.segments, ctx.state.videoDuration);
            message.pointPermanent = true;
        }
    }
    ctx.response.bodyBytes = IpadViewProgressReply.toBinary(message);
    return next();
};

export const handleDmViewReply: Middleware = (ctx, next) => {
    const message = DmViewReply.fromBinary(ctx.response.bodyBytes);
    message.qoe = undefined;
    message.activityMeta.length = 0;
    if (message.command?.commandDms.length) {
        message.command.commandDms.length = 0;
    }
    ctx.response.bodyBytes = DmViewReply.toBinary(message);
    return next();
};

export const handleDmSegMobileReq: Middleware = async (ctx, next) => {
    if (!ctx.state.isDanmakuAirborneEffective) {
        exit();
    }
    const body = ctx.request.bodyBytes;
    const data = body[0] ? ungzip(body.subarray(5)) : body.subarray(5);
    const message = DmSegMobileReq.fromBinary(data);
    if (message.type !== 1) {
        exit();
    }
    const { pid, oid } = message;
    const videoId = toBvid(pid);
    await Promise.all([fetchBilibili(ctx, 1), fetchSponsorBlock(ctx, videoId, oid)]);
    if (ctx.state.segments) {
        return next();
    }
};

export const handleDmSegMobileReply: Middleware = (ctx, next) => {
    const message = DmSegMobileReply.fromBinary(ctx.response.bodyBytes);
    if (ctx.state.segments) {
        message.elems.push(...createAirborneDanmaku(ctx.state.segments));
    }
    ctx.response.bodyBytes = DmSegMobileReply.toBinary(message);
    return next();
};

function createAirborneDanmaku(segments: number[][]): DanmakuElem[] {
    const offset = 2000;
    return segments.map((segment, index) => {
        const id = BigInt(index + 1);
        const start = Math.floor(segment[0] * 1000) + offset;
        const end = Math.floor(segment[1] * 1000);
        return {
            id,
            progress: start,
            mode: 5,
            fontsize: 50,
            color: 16777215,
            midHash: '1948dd5d',
            content: '空指部已就位',
            ctime: 1735660800n,
            weight: 11,
            action: `airborne:${end}`,
            pool: 0,
            idStr: String(id),
            attr: 1310724,
            animation: '',
            extra: '',
            colorful: DmColorfulType.NONE_TYPE,
            type: 1,
            oid: 212364987n,
            dmFrom: 1,
        };
    });
}

export const handleMainListReply: Middleware = (ctx, next) => {
    const message = MainListReply.fromBinary(ctx.response.bodyBytes);
    message.cm = undefined;
    message.mixedCards.length = 0;
    const excludeTypes = [Type.CM, Type.OPERATION];
    message.subjectTopCards = message.subjectTopCards.filter(item => !excludeTypes.includes(item.type));
    if (ctx.argument.purifyComment) {
        const excludeLinkPattern = /https:\/\/b23\.tv\/(?:cm|mall)/;
        const excludeKeywordPattern = /淘宝|某宝|天猫|京东|狗东|拼多多|饿了么|美团|转转|妙界|神气小鹿/;
        message.topReplies = message.topReplies.filter(reply => {
            const urls = reply.content?.urls || {};
            const replyMessage = reply.content?.message || '';
            return (
                !Object.keys(urls).some(url => excludeLinkPattern.test(url)) &&
                !excludeLinkPattern.test(replyMessage) &&
                !excludeKeywordPattern.test(replyMessage)
            );
        });
    }
    ctx.response.bodyBytes = MainListReply.toBinary(message);
    return next();
};

export const handleDynAllReply: Middleware = (ctx, next) => {
    const { displayUpList, optimizeCdn, cdnHost } = ctx.argument;
    const message = DynAllReply.fromBinary(ctx.response.bodyBytes);
    message.topicList = undefined;
    if (message.dynamicList) {
        message.dynamicList.list = handleDynamicList(message.dynamicList.list, optimizeCdn, cdnHost);
    }
    handleUpList(message, displayUpList);
    ctx.response.bodyBytes = DynAllReply.toBinary(message);
    return next();
};

function handleUpList(message: DynAllReply, displayUpList: string): void {
    if (displayUpList === 'show' || getDevice().startsWith('iPad')) {
        return;
    }
    if (displayUpList === 'hide' || !message.upList?.showLiveNum) {
        message.upList = undefined;
        return;
    }
    const { list, listSecond } = message.upList;
    const lastItem = listSecond[listSecond.length - 1];
    if (lastItem) {
        lastItem.separator = true;
        message.upList.list = [...listSecond, ...list];
        listSecond.length = 0;
    }
}

export const handleDynAllPersonalReply: Middleware = (ctx, next) => {
    const message = DynAllPersonalReply.fromBinary(ctx.response.bodyBytes);
    message.list = handleDynamicList(message.list, true, ctx.argument.cdnHost);
    ctx.response.bodyBytes = DynAllPersonalReply.toBinary(message);
    return next();
};

export const handleDynVideoReply: Middleware = (ctx, next) => {
    const message = DynVideoReply.fromBinary(ctx.response.bodyBytes);
    if (message.dynamicList) {
        message.dynamicList.list = handleDynamicList(message.dynamicList.list, true, ctx.argument.cdnHost);
    }
    ctx.response.bodyBytes = DynVideoReply.toBinary(message);
    return next();
};

export const handleDynVideoPersonalReply: Middleware = (ctx, next) => {
    const message = DynVideoPersonalReply.fromBinary(ctx.response.bodyBytes);
    message.list = handleDynamicList(message.list, true, ctx.argument.cdnHost);
    ctx.response.bodyBytes = DynVideoPersonalReply.toBinary(message);
    return next();
};

function handleDynamicList(dynamicItems: DynamicItem[], optimizeCdn: boolean, host: string): DynamicItem[] {
    const excludeTypes = [DynamicType.AD, DynamicType.LIVE_RCMD];
    return dynamicItems.filter(item => {
        if (excludeTypes.includes(item.cardType)) {
            return false;
        }
        if (optimizeCdn && (item.cardType === DynamicType.AV || item.cardType === DynamicType.UGC_SEASON)) {
            let uri: string | undefined;
            item.modules.forEach(module => {
                if (module.moduleItem.oneofKind !== 'moduleDynamic') return;
                if (module.moduleItem.moduleDynamic.moduleItem.oneofKind === 'dynArchive') {
                    uri = optimizeMediaUri(module.moduleItem.moduleDynamic.moduleItem.dynArchive.uri, host);
                    module.moduleItem.moduleDynamic.moduleItem.dynArchive.uri = uri;
                } else if (module.moduleItem.moduleDynamic.moduleItem.oneofKind === 'dynUgcSeason') {
                    uri = optimizeMediaUri(module.moduleItem.moduleDynamic.moduleItem.dynUgcSeason.uri, host);
                    module.moduleItem.moduleDynamic.moduleItem.dynUgcSeason.uri = uri;
                }
            });
            if (item.extend) {
                item.extend.cardUrl = uri || optimizeMediaUri(item.extend.cardUrl, host);
            }
        }
        return true;
    });
}

export const handlePopularReply: Middleware = (ctx, next) => {
    const { optimizeCdn, cdnHost } = ctx.argument;
    const message = PopularReply.fromBinary(ctx.response.bodyBytes);
    const excludeTypes = ['rcmdOneItem', 'smallCoverV5Ad', 'topicList'];
    message.items = message.items.filter(item => {
        if (excludeTypes.includes(item.item.oneofKind as string)) {
            return false;
        }
        if (item.item.oneofKind === 'smallCoverV5') {
            const card = item.item.smallCoverV5;
            if (!card.base || card.base.fromType !== 'recommend' || card.base.adInfo.length) {
                return false;
            }
            if (optimizeCdn) {
                card.base.uri = optimizeMediaUri(card.base.uri, cdnHost);
            }
        }
        return true;
    });
    ctx.response.bodyBytes = PopularReply.toBinary(message);
    return next();
};

export const handleSearchAllResponse: Middleware = (ctx, next) => {
    const { optimizeCdn, cdnHost } = ctx.argument;
    const message = SearchAllResponse.fromBinary(ctx.response.bodyBytes);
    const excludePattern = /_ad_?/;
    message.item = message.item.filter(item => {
        if (excludePattern.test(item.linktype)) {
            return false;
        }
        if (optimizeCdn) {
            item.uri = optimizeMediaUri(item.uri, cdnHost);
        }
        return true;
    });
    ctx.response.bodyBytes = SearchAllResponse.toBinary(message);
    return next();
};

export const handleCursorV2Reply: Middleware = (ctx, next) => {
    const { cdnHost } = ctx.argument;
    const message = CursorV2Reply.fromBinary(ctx.response.bodyBytes);
    message.items.forEach(item => {
        item.uri = optimizeMediaUri(item.uri, cdnHost);
    });
    ctx.response.bodyBytes = CursorV2Reply.toBinary(message);
    return next();
};

export const fetchUpstream: Middleware = async (ctx, next) => {
    await fetchBilibili(ctx);
    return next();
};

async function fetchBilibili(ctx: Context<State>, maxAttempts = 2) {
    const { method, url: sourceUrl, headers, bodyBytes } = ctx.request;
    const url = new URL(sourceUrl);
    const hosts = ['grpc.biliapi.net', 'app.bilibili.com'];

    const startIndex = hosts.indexOf(url.hostname);
    const endIndex = Math.min(startIndex + maxAttempts, hosts.length);

    for (let i = startIndex; i < endIndex; i++) {
        url.hostname = hosts[i];
        const request = { method, url: url.toString(), headers, body: bodyBytes, timeout: 3 };
        try {
            const response = await ctx.fetch(request);

            if (response.status === 200 && response.bodyBytes) {
                ctx.response.headers = response.headers;
                ctx.response.bodyBytes = response.bodyBytes;
                ctx.response.trailers = response.trailers;
                return;
            }

            Logger.info('[Bilibili] Invalid response', {
                method: request.method,
                url: request.url,
                status: response.status,
                headers: response.headers,
                body: response.bodyBytes,
            });
        } catch (e) {
            Logger.info('[Bilibili]', e, {
                method: request.method,
                url: request.url,
            });
        }
    }

    Logger.error('[Bilibili] All hosts failed', {
        method: ctx.method,
        url: ctx.request.url,
    });

    exit(1);
}

async function fetchSponsorBlock(ctx: Context<State>, videoId: string, cid: bigint): Promise<void> {
    try {
        const { status, body } = await fetchSkipSegments(ctx, videoId, cid);

        Logger.debug('[SponsorBlock]', { videoId, status, body });

        if (status !== 200 || !body || body === '[]') {
            return;
        }

        const { segments, videoDuration } = parseSegments(body, !ctx.state.isDanmakuAirborneEffective);
        if (segments.length) {
            ctx.state.segments = segments;
            ctx.state.videoDuration = videoDuration;
        }
    } catch (e) {
        Logger.info('[SponsorBlock]', e);
    }
}

function handleChronos(chronos: Chronos, variant: string): void {
    const chronosMd5Map: Record<string, string> = {
        universal: 'd13207cab74487d06c6383c92f80f355',
        hd2: 'e5a968f1a5055bbe5c12e67b100a6dcb',
        inter: '8c3feda2e92bf60e8a7aeade1a231586',
        ff79681ff70ee124279e642e9bf03e07: 'd13207cab74487d06c6383c92f80f355', // universal 3.13.4
        '45b564f5ba1fdd3746406937059addd8': 'e5a968f1a5055bbe5c12e67b100a6dcb', // hd 3.8.20
        '325e7073ffc6fb5263682fecdcd1058f': '932002070dc1b51241198a074d2279fc', // hd 2.7.4
        '3a14beddd23328eaddfe9f0eb048d713': '8c3feda2e92bf60e8a7aeade1a231586', // inter 2.7.3
    };
    let processedMd5 = chronosMd5Map[chronos.md5];
    if (!processedMd5) {
        processedMd5 = chronosMd5Map[variant] || chronosMd5Map.universal;
        Logger.debug(
            `MD5 mismatch detected. Received: ${chronos.md5}; File: ${chronos.file}.`,
            'Please update the app or script to the latest version.',
            'If you are already using the latest version, please contact the author for adjustments.'
        );
    }
    chronos.md5 = processedMd5;
    chronos.file = `https://raw.githubusercontent.com/kokoryh/chronos/refs/heads/master/${processedMd5}.zip`;
    chronos.sign = undefined;
}
