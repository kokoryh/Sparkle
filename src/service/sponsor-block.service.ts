import { Context } from '@core/context';
import { FetchResponse } from '@/types/context';
import { Argument, State } from '@/script/bilibili/protobuf/middleware';

export interface SegmentItem {
    cid: string;
    category: string;
    actionType: string;
    segment: [number, number];
    UUID: string;
    videoDuration: number;
    locked: number;
    votes: number;
    description: string;
}

export function fetchSkipSegments(ctx: Context<State, Argument>, videoId: string, cid = ''): Promise<FetchResponse> {
    cid = cid !== '0' ? cid : '';
    return ctx.fetch({
        method: 'get',
        url: `https://${ctx.argument.bsbHost}/api/skipSegments?videoID=${videoId}&cid=${cid}&category=sponsor`,
        headers: {
            'accept-encoding': 'gzip, deflate, br',
            origin: 'https://github.com/kokoryh/Sparkle/blob/master/release/surge/module/bilibili.sgmodule',
            'x-ext-version': '1.0.0',
        },
        timeout: 3, // no more than 3 seconds
        policy: ctx.argument.bsbPolicy,
    });
}
