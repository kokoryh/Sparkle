import { matchUrlSuffix, Router } from '@core/router';
import { parseUserAgent } from '../middleware';
import {
    handlePlayViewUniteReply,
    handlePlayViewReply,
    handlePgcPlayViewReply,
    handleViewReply,
    handleAIRelateAsyncReply,
    handleRelatesFeedReply,
    handleViewProgressReply,
    handleIpadViewReply,
    handleIpadRelatesFeedReply,
    handleIpadViewProgressReply,
    handleDmViewReply,
    handleMainListReply,
    handleDynAllReply,
    handleDynAllPersonalReply,
    handleDynVideoReply,
    handleDynVideoPersonalReply,
    handlePopularReply,
    handleSearchAllResponse,
    handleCursorV2Reply,
} from '../handler';
// import { handleDefaultWordsReply, handleModeStatusReply, handleTFInfoReply } from '../deprecated-handler';

const router = new Router({
    matchPath: matchUrlSuffix,
});

router.post('playerunite.v1.Player/PlayViewUnite', handlePlayViewUniteReply);
router.post('playurl.v1.PlayURL/PlayView', handlePlayViewReply);
router.post('player.v2.PlayURL/PlayView', handlePgcPlayViewReply);
router.post('viewunite.v1.View/View', handleViewReply);
router.post('viewunite.v1.View/AIRelateAsync', handleAIRelateAsyncReply);
router.post('viewunite.v1.View/RelatesFeed', handleRelatesFeedReply);
router.post('viewunite.v1.View/ViewProgress', parseUserAgent, handleViewProgressReply);
router.post('view.v1.View/View', handleIpadViewReply);
router.post('view.v1.View/RelatesFeed', handleIpadRelatesFeedReply);
router.post('view.v1.View/ViewProgress', parseUserAgent, handleIpadViewProgressReply);
router.post('v1.DM/DmView', handleDmViewReply);
router.post('v1.Reply/MainList', handleMainListReply);
router.post('v2.Dynamic/DynAll', handleDynAllReply);
router.post('v2.Dynamic/DynAllPersonal', handleDynAllPersonalReply);
router.post('v2.Dynamic/DynVideo', handleDynVideoReply);
router.post('v2.Dynamic/DynVideoPersonal', handleDynVideoPersonalReply);
router.post('v1.Popular/Index', handlePopularReply);
router.post('v1.Search/SearchAll', handleSearchAllResponse);
router.post('v1.History/CursorV2', handleCursorV2Reply);

// router.post('v1.Search/DefaultWords', handleDefaultWordsReply);
// router.post('v1.Teenagers/ModeStatus', handleModeStatusReply);
// router.post('view.v1.View/TFInfo', handleTFInfoReply);

export { router };
