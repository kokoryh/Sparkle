import { getDevice } from '@utils/index';
import { optimizeMediaResource, optimizeMediaUri } from '@utils/bilibili';
import {
    Layout,
    Splash,
    FeedIndex,
    CardType,
    GotoType,
    FeedIndexStory,
    AccountMine,
    AccountInfo,
    LiveFeedInfo,
    LiveCardType,
    LiveRoomInfo,
    LiveUserInfo,
    PGCPage,
    PGCModule,
    PGCModuleData,
} from './types';
import { Middleware } from './middleware';
import { getLayoutData, getIpadLayoutData, getSectionData, getCreatorHubData, getVIPData } from './data';

export const handleLayout: Middleware<Layout> = (ctx, next) => {
    const { data } = ctx.state.message;

    const isIpad = getDevice().startsWith('iPad');
    patchValue(data, isIpad ? getIpadLayoutData(ctx.state.i18n) : getLayoutData(ctx.state.i18n));

    return next();
};

export const handleSplash: Middleware<Splash> = (ctx, next) => {
    const { data } = ctx.state.message;

    patchValue(data, {
        account: undefined,
        event_list: undefined,
        preload: undefined,
        show: undefined,
        max_time: 0,
        min_interval: 31536000,
        pull_interval: 31536000,
    });

    if (Array.isArray(data.list)) {
        patchValue(data.list, {
            duration: 0,
            begin_time: 2524579200,
            end_time: 2524665599,
            enable_pre_download: false,
        });
    }

    return next();
};

export const handleFeedIndex: Middleware<FeedIndex> = (ctx, next) => {
    const { optimizeCdn, cdnHost } = ctx.argument;
    const { data } = ctx.state.message;

    if (Array.isArray(data.items)) {
        const includeTypes = [CardType.SMALL_COVER_V2, CardType.LARGE_COVER_SINGLE_V9, CardType.LARGE_COVER_V1];
        data.items = data.items.filter(item => {
            if (
                item.banner_item ||
                item.ad_info ||
                item.card_goto !== GotoType.AV ||
                !includeTypes.includes(item.card_type)
            ) {
                return false;
            }
            if (optimizeCdn) {
                item.uri = optimizeMediaUri(item.uri, cdnHost);
            }
            return true;
        });
    }

    return next();
};

export const handleFeedIndexStory: Middleware<FeedIndexStory> = (ctx, next) => {
    const { optimizeCdn, cdnHost } = ctx.argument;
    const { data } = ctx.state.message;

    if (Array.isArray(data.items)) {
        const excludeTypes = [GotoType.VERTICAL_AD_AV, GotoType.VERTICAL_AD_LIVE, GotoType.VERTICAL_AD_PICTURE];
        data.items = data.items.filter(item => {
            if (item.ad_info || !item.card_goto || excludeTypes.includes(item.card_goto)) {
                return false;
            }
            if (optimizeCdn) {
                item.uri = optimizeMediaUri(item.uri, cdnHost);
            }
            item.story_cart_icon = undefined;
            item.free_flow_toast = undefined;
            item.image_infos = undefined;
            item.course_info = undefined;
            item.game_info = undefined;
            return true;
        }, []);
    }

    return next();
};

export const handleAccountMine: Middleware<AccountMine> = (ctx, next) => {
    const { showCreatorHub } = ctx.argument;
    const { data } = ctx.state.message;
    const { i18n } = ctx.state;

    patchValue(data, getSectionData(i18n));

    if (showCreatorHub && data.sections_v2) {
        data.sections_v2.splice(1, 0, getCreatorHubData(i18n));
    }

    data.vip = getVIPData();
    data.vip_type = 2;
    data.answer = undefined;
    data.live_tip = undefined;
    data.vip_section = undefined;
    data.vip_section_v2 = undefined;
    data.modular_vip_section = undefined;

    return next();
};

export const handleAccountMyInfo: Middleware<AccountInfo> = (ctx, next) => {
    const { data } = ctx.state.message;

    data.vip = getVIPData();

    return next();
};

export const handleLiveFeedInfo: Middleware<LiveFeedInfo> = (ctx, next) => {
    const { data } = ctx.state.message;

    if (Array.isArray(data.card_list)) {
        const excludeTypes = [LiveCardType.BANNER_V2, LiveCardType.ACTIVITY_CARD_V1];
        data.card_list = data.card_list.filter(item => !excludeTypes.includes(item.card_type));
    }

    return next();
};

export const handleLiveRoomInfo: Middleware<LiveRoomInfo> = (ctx, next) => {
    const { data } = ctx.state.message;

    data.big_card_info = null;
    data.show_reserve_status = false;
    if (data.reserve_info) data.reserve_info.show_reserve_status = false;
    if (data.shopping_info) data.shopping_info.is_show = 0;

    if (data.activity_banner_info) {
        setAllValuesToNull(data.activity_banner_info);
    }

    if (data.function_card) {
        setAllValuesToNull(data.function_card);
    }

    if (data.new_tab_info) {
        const newTabInfo = data.new_tab_info;
        if (Array.isArray(newTabInfo.outer_list)) {
            newTabInfo.outer_list = newTabInfo.outer_list.filter(item => item.biz_id !== 33);
        }

        if (Array.isArray(newTabInfo.candidate_list) && Array.isArray(newTabInfo.v2_outer_list)) {
            const excludeBizIds = [33, 36, 162, 186];
            newTabInfo.candidate_list = newTabInfo.candidate_list.filter(item => !excludeBizIds.includes(item.biz_id));
            newTabInfo.v2_outer_list.forEach(item => {
                item.indices = item.indices.filter(id => !excludeBizIds.includes(id));
            });
        }
    }

    if (data.room_info.short_id === 255) {
        data.room_info.background_render_type = 0;
        data.room_info.app_background = 'https://i0.hdslb.com/bfs/new_dyn/2dd8a4aa9fde3587b1a716957a07337013999324.png';
    }

    return next();
};

export const handleLiveUserInfo: Middleware<LiveUserInfo> = (ctx, next) => {
    const { data } = ctx.state.message;

    data.play_together_info = undefined;
    data.play_together_info_v2 = undefined;

    if (data.function_card) {
        setAllValuesToNull(data.function_card);
    }

    return next();
};

function patchValue<T extends object, P extends object>(target: T | T[], patch: P): void {
    const keys = Object.keys(patch);
    for (const obj of Array.isArray(target) ? target : [target]) {
        for (const key of keys) {
            if (Object.hasOwn(obj, key)) {
                (obj as Record<string, unknown>)[key] = (patch as Record<string, unknown>)[key];
            }
        }
    }
}

function setAllValuesToNull(functionCard: Record<string, unknown>) {
    Object.keys(functionCard).forEach(key => (functionCard[key] = null));
}

export const handlePGCPage: Middleware<PGCPage> = (ctx, next) => {
    const { optimizeCdn, cdnHost } = ctx.argument;
    const { data } = ctx.state.message;

    data.modules = data.modules.filter(module => {
        if (module.type === 'TIP' || module.type === 'TIP_V2') {
            return false;
        }
        if (module.type === 'BANNER') {
            module.module_data.items = module.module_data.items.filter(item => {
                return item.url && !item.url.startsWith('https://www.bilibili.com/blackboard/era/');
            });
            return true;
        }
        if (optimizeCdn) {
            handlePGCModuleData(module, cdnHost);
        }
        return true;
    });

    return next();
};

export const handlePGCModule: Middleware<PGCModule> = (ctx, next) => {
    const { optimizeCdn, cdnHost } = ctx.argument;
    const { data } = ctx.state.message;

    if (optimizeCdn) {
        handlePGCModuleData(data, cdnHost);
    }

    return next();
};

function handlePGCModuleData(module: PGCModuleData, host: string): void {
    if (module.type === 'FOLLOW_C') {
        module.module_data.items.forEach(item => {
            item.url = optimizeMediaUri(item.url, host);
        });
    } else if (module.type === 'FALL_FEED') {
        module.module_data.items.forEach(item => {
            item.url = optimizeMediaUri(item.url, host);
            const { video, audio, dolby } = item.inline_info?.player_info?.dash || {};
            if (Array.isArray(video)) {
                video.forEach(item => optimizeMediaResource(item, host));
            }
            if (Array.isArray(audio)) {
                audio.forEach(item => optimizeMediaResource(item, host));
            }
            if (Array.isArray(dolby?.audio)) {
                dolby.audio.forEach(item => optimizeMediaResource(item, host));
            }
        });
    }
}
